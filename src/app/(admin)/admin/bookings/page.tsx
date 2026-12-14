'use client';

import { useMemo, useState } from 'react';
import { Eye } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiBooking, ApiService } from '@/lib/types';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Field, Select } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

const tone: Record<string, BadgeTone> = {
  PENDING_PAYMENT: 'warning', CONFIRMED: 'sapphire', ASSIGNED: 'rose',
  IN_PROGRESS: 'success', COMPLETED: 'neutral', CANCELLED: 'danger',
};
const statuses = ['ALL', 'PENDING_PAYMENT', 'CONFIRMED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
function priceOf(b: ApiBooking) {
  const snapshot = typeof b.price_snapshot === 'string' ? JSON.parse(b.price_snapshot) : b.price_snapshot;
  return Number(snapshot?.totalIdr ?? 0);
}

export default function AdminBookingsPage() {
  const [status, setStatus] = useState('ALL');
  const [message, setMessage] = useState('');
  const { data: bookings, loading, error, refresh } = useApiData<ApiBooking[]>('/admin/bookings');
  const { data: services } = useApiData<ApiService[]>('/services');
  const { data: therapists } = useApiData<Array<{ id: string; display_name: string }>>('/admin/therapists');
  const nameOf = (id: string) => services?.find((s) => s.id === id)?.name ?? id;
  const therapistName = (id: string | null) => id ? therapists?.find((t) => t.id === id)?.display_name ?? id : 'Unassigned';

  const rows = useMemo(() => (bookings ?? []).filter((b) => status === 'ALL' || b.status === status), [bookings, status]);

  async function action(booking: ApiBooking, event: 'assign' | 'start' | 'complete' | 'no-show', therapistId?: string) {
    setMessage('');
    try {
      await api.post(`/admin/bookings/${booking.id}/${event}`, therapistId ? { therapistId } : undefined);
      refresh();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Action failed'); }
  }

  const columns: readonly Column<ApiBooking>[] = [
    { key: 'code', header: 'Code', render: (b) => <span className="tabular font-semibold text-sapphire">{b.code}</span> },
    { key: 'customer', header: 'Customer', render: (b) => <div><p className="font-medium text-slate">{b.customer_id}</p><p className="tabular text-[11px] text-muted">{formatDate(new Date(b.scheduled_start).toISOString())}</p></div> },
    { key: 'service', header: 'Service', render: (b) => nameOf(b.service_id) },
    { key: 'therapist', header: 'Therapist', render: (b) => therapistName(b.therapist_id) },
    { key: 'time', header: 'Time', render: (b) => <span className="tabular">{formatTime(new Date(b.scheduled_start).toISOString())}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge tone={tone[b.status] ?? 'neutral'} dot>{b.status.replace('_', ' ')}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', render: (b) => <span className="tabular font-semibold">{formatIdr(priceOf(b))}</span> },
    { key: 'actions', header: '', align: 'right', render: (b) => (
      <div className="flex justify-end gap-1">
        {b.status === 'CONFIRMED' && <Button size="sm" variant="secondary" onClick={() => action(b, 'assign', therapists?.[0]?.id)}>Assign</Button>}
        {b.status === 'ASSIGNED' && <Button size="sm" variant="secondary" onClick={() => action(b, 'start')}>Start</Button>}
        {b.status === 'IN_PROGRESS' && <Button size="sm" onClick={() => action(b, 'complete')}>Complete</Button>}
        {['CONFIRMED', 'ASSIGNED'].includes(b.status) && <Button size="sm" variant="ghost" onClick={() => action(b, 'no-show')}><Eye size={14} aria-hidden="true" /> No-show</Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <div className="mb-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Operations</p><h1 className="mt-2 font-display text-4xl text-sapphire">Bookings</h1><p className="mt-1 text-sm text-muted">Assign therapists, track progress and resolve exceptions.</p></div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}
      <Card className="mb-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="status-filter">
            <Select id="status-filter" value={status} onChange={(e) => setStatus(e.target.value)}>
              {statuses.map((s) => <option key={s} value={s}>{s === 'ALL' ? 'All statuses' : s.replace('_', ' ')}</option>)}
            </Select>
          </Field>
          <Field label="Therapist" htmlFor="therapist-filter">
            <Select id="therapist-filter" defaultValue="ALL"><option value="ALL">All therapists</option>{(therapists ?? []).map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}</Select>
          </Field>
        </div>
      </Card>
      <p className="mb-3 tabular text-sm text-muted">{loading ? 'Loading…' : `${rows.length} bookings`}</p>
      {error && <p role="alert" className="mb-4 rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? <Skeleton className="h-64" /> : (
        <DataTable columns={columns} rows={rows} rowKey={(b) => b.id} darkHeader emptyMessage="No bookings match this filter." mobileCard={(b) => (
          <div><div className="flex items-start justify-between gap-2"><span className="tabular font-semibold text-sapphire">{b.code}</span><Badge tone={tone[b.status] ?? 'neutral'}>{b.status.replace('_', ' ')}</Badge></div><p className="mt-1 text-sm text-slate">{nameOf(b.service_id)} · {therapistName(b.therapist_id)}</p><p className="tabular text-xs text-muted">{formatDate(new Date(b.scheduled_start).toISOString())}, {formatTime(new Date(b.scheduled_start).toISOString())}</p><div className="mt-3 text-right"><span className="tabular font-semibold">{formatIdr(priceOf(b))}</span></div></div>
        )} />
      )}
    </div>
  );
}
