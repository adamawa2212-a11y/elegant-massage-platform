'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Settings2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { Earning } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Tabs } from '@/components/ui/tabs';
import { Avatar, Skeleton } from '@/components/ui/primitives';

interface AdminTherapist {
  id: string; display_name: string; gender: string; skill_tags: string;
  years_experience: number; average_rating: number; completed_bookings: number; status: string;
  bank_name: string; bank_account_number: string;
}
interface PerformanceRow { id: string; therapist: string; bookings: number; revenueIdr: number; commissionIdr: number }

const tabItems = [{ key: 'profiles', label: 'Profiles' }, { key: 'performance', label: 'Performance' }];

export default function AdminTherapistsPage() {
  const [tab, setTab] = useState('profiles');
  const [message, setMessage] = useState('');
  const { data: therapists, loading, refresh } = useApiData<AdminTherapist[]>('/admin/therapists');
  const { data: earnings } = useApiData<Earning[]>('/admin/finance/earnings');

  const performance: PerformanceRow[] = (therapists ?? []).map((t) => {
    const rows = (earnings ?? []).filter((e) => e.therapist_id === t.id);
    return {
      id: t.id, therapist: t.display_name, bookings: rows.length,
      revenueIdr: rows.reduce((sum, e) => sum + e.gross_idr, 0),
      commissionIdr: rows.reduce((sum, e) => sum + e.commission_idr, 0),
    };
  });

  async function toggleStatus(t: AdminTherapist) {
    setMessage('');
    try {
      await api.patch(`/admin/therapists/${t.id}/status`, { status: t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' });
      refresh();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Update failed'); }
  }

  const columns: readonly Column<AdminTherapist>[] = [
    { key: 'name', header: 'Therapist', render: (t) => <div className="flex items-center gap-3"><Avatar name={t.display_name} size="sm" /><div><p className="font-semibold text-slate">{t.display_name}</p><p className="text-[11px] text-muted">{t.years_experience} yrs · {t.gender === 'F' ? 'Female' : 'Male'}</p></div></div> },
    { key: 'specialty', header: 'Specialties', render: (t) => <div className="flex flex-wrap gap-1">{(JSON.parse(t.skill_tags) as string[]).slice(0, 2).map((s) => <Badge key={s} tone="sapphire">{s}</Badge>)}</div> },
    { key: 'rating', header: 'Rating', align: 'right', render: (t) => <span className="tabular">★ {Number(t.average_rating).toFixed(1)}</span> },
    { key: 'completed', header: 'Sessions', align: 'right', render: (t) => <span className="tabular">{t.completed_bookings}</span> },
    { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'ACTIVE' ? 'success' : 'warning'} dot>{t.status}</Badge> },
    { key: 'bank', header: 'Payout account', render: (t) => <span className="tabular text-xs text-muted">{t.bank_name} · {t.bank_account_number}</span> },
    { key: 'action', header: '', align: 'right', render: (t) => (
      <div className="flex justify-end gap-1"><Button size="sm" variant="ghost" onClick={() => toggleStatus(t)}>{t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</Button><Link href={`/admin/therapists/${t.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-rose-deep hover:underline"><Settings2 size={14} /> Manage</Link></div>
    ) },
  ];

  const perfColumns: readonly Column<PerformanceRow>[] = [
    { key: 'therapist', header: 'Therapist', render: (p) => <span className="font-semibold text-slate">{p.therapist}</span> },
    { key: 'bookings', header: 'Bookings', align: 'right', render: (p) => <span className="tabular">{p.bookings}</span> },
    { key: 'revenue', header: 'Revenue', align: 'right', render: (p) => <span className="tabular">{formatIdr(p.revenueIdr)}</span> },
    { key: 'commission', header: 'Commission', align: 'right', render: (p) => <span className="tabular">{formatIdr(p.commissionIdr)}</span> },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Team</p><h1 className="mt-2 font-display text-4xl text-sapphire">Therapist management</h1><p className="mt-1 text-sm text-muted">Profiles, status and performance.</p></div>
        <Button disabled><Plus size={15} aria-hidden="true" /> Add therapist</Button>
      </div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}
      <div className="mb-5"><Tabs items={tabItems} active={tab} onChange={setTab} aria-label="Therapist sections" /></div>
      {loading ? <Skeleton className="h-64" /> : tab === 'profiles'
        ? <DataTable columns={columns} rows={therapists ?? []} rowKey={(t) => t.id} darkHeader />
        : <DataTable columns={perfColumns} rows={performance} rowKey={(p) => p.id} darkHeader />}
    </div>
  );
}
