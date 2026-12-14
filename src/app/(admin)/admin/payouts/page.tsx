'use client';

import { useState } from 'react';
import { Banknote, Download } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { PayoutBatch } from '@/lib/types';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { StatCard } from '@/components/ui/stat-card';
import { Skeleton } from '@/components/ui/primitives';

const tone: Record<PayoutBatch['status'], BadgeTone> = { DRAFT: 'warning', APPROVED: 'sapphire', PAID: 'success' };

export default function AdminPayoutsPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: batches, loading, refresh } = useApiData<PayoutBatch[]>('/admin/finance/payout-batches');

  async function act(path: string, body?: unknown) {
    setMessage(''); setBusy(true);
    try { await api.post(path, body); refresh(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Action failed'); }
    finally { setBusy(false); }
  }

  const approved = (batches ?? []).filter((b) => b.status === 'APPROVED');
  const paid = (batches ?? []).filter((b) => b.status === 'PAID');
  const totalPaid = paid.reduce((sum, b) => sum + b.total_amount_idr, 0);

  const columns: readonly Column<PayoutBatch>[] = [
    { key: 'batch', header: 'Batch', render: (b) => <span className="tabular font-semibold text-sapphire">{b.batch_number}</span> },
    { key: 'period', header: 'Period', render: (b) => <span className="tabular text-xs">{b.period_start.slice(0, 10)} → {b.period_end.slice(0, 10)}</span> },
    { key: 'entries', header: 'Therapists', align: 'right', render: (b) => <span className="tabular">{b.entry_count}</span> },
    { key: 'amount', header: 'Net payable', align: 'right', render: (b) => <span className="tabular font-semibold">{formatIdr(b.total_amount_idr)}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge tone={tone[b.status]} dot>{b.status}</Badge> },
    { key: 'action', header: '', align: 'right', render: (b) => (
      <div className="flex justify-end gap-1">
        {b.status === 'DRAFT' && <Button size="sm" variant="secondary" disabled={busy} onClick={() => act(`/admin/finance/payout-batches/${b.id}/approve`)}>Approve</Button>}
        {b.status === 'APPROVED' && <Button size="sm" disabled={busy} onClick={() => act(`/admin/finance/payout-batches/${b.id}/mark-paid`, { externalRef: `TRF-${Date.now()}` })}>Mark as paid</Button>}
      </div>
    ) },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Settlements</p><h1 className="mt-2 font-display text-4xl text-sapphire">Payouts</h1><p className="mt-1 text-sm text-muted">Weekly fee settlements between therapists and the platform.</p></div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled><Download size={15} aria-hidden="true" /> Export</Button>
          <Button disabled={busy} onClick={() => act('/admin/finance/payout-batches', { periodStart: '2026-12-01T00:00:00Z', periodEnd: '2026-12-31T00:00:00Z' })}><Banknote size={15} aria-hidden="true" /> Generate batch</Button>
        </div>
      </div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending approval" value={String((batches ?? []).filter((b) => b.status === 'DRAFT').length)} hint="batches" />
        <StatCard label="Approved" value={<span className="tabular">{formatIdr(approved.reduce((s, b) => s + b.total_amount_idr, 0))}</span>} hint="ready to transfer" />
        <StatCard label="Paid to date" value={<span className="tabular">{formatIdr(totalPaid)}</span>} hint={`${paid.length} batches`} />
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div><h2 className="font-display text-2xl text-sapphire">Payout batches</h2><p className="text-xs text-muted">All amounts in IDR · Asia/Jakarta</p></div>
          <Badge tone="rose">Weekly cycle</Badge>
        </CardHeader>
        <CardBody className="overflow-hidden p-0">
          {loading ? <div className="p-6"><Skeleton className="h-48" /></div> : (
            <DataTable columns={columns} rows={batches ?? []} rowKey={(b) => b.id} darkHeader emptyMessage="No payout batches generated yet." mobileCard={(b) => (
              <div><div className="flex items-start justify-between gap-2"><span className="tabular font-semibold text-sapphire">{b.batch_number}</span><Badge tone={tone[b.status]}>{b.status}</Badge></div><p className="tabular mt-1 text-xs text-muted">{b.period_start.slice(0, 10)} → {b.period_end.slice(0, 10)}</p><div className="mt-3 text-right"><span className="tabular font-semibold">{formatIdr(b.total_amount_idr)}</span></div></div>
            )} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
