'use client';

import { useState } from 'react';
import { Download, FileBarChart } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Field, Select } from '@/components/ui/field';
import { StatCard } from '@/components/ui/stat-card';
import { Skeleton } from '@/components/ui/primitives';

interface ReportRow {
  id?: string; code?: string; category?: string; description?: string;
  occurred_at?: string; incurred_at?: string; scheduled_start?: string;
  code_or_id?: string; amount_idr?: number; status?: string;
  debit_account?: string; credit_account?: string;
}
const tabs = [
  { key: 'bookings', label: 'Bookings' }, { key: 'revenue', label: 'Revenue' },
  { key: 'expenses', label: 'Expenses' }, { key: 'commissions', label: 'Commissions' },
  { key: 'performance', label: 'Performance' },
];

const columns: readonly Column<ReportRow>[] = [
  { key: 'ref', header: 'Reference', render: (r) => <span className="tabular font-semibold text-sapphire">{r.code ?? r.id ?? r.description ?? '—'}</span> },
  { key: 'detail', header: 'Detail', render: (r) => r.description ?? `${r.debit_account ?? ''} → ${r.credit_account ?? ''}` },
  { key: 'date', header: 'Date', render: (r) => <span className="tabular">{r.occurred_at ?? r.incurred_at ?? r.scheduled_start ?? '—'}</span> },
  { key: 'status', header: 'Status', render: (r) => <Badge tone="neutral">{r.status ?? '—'}</Badge> },
  { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="tabular font-semibold">{formatIdr(Number(r.amount_idr ?? 0))}</span> },
];

export default function AdminReportsPage() {
  const [tab, setTab] = useState('bookings');
  const [days, setDays] = useState('30');
  const [message, setMessage] = useState('');
  const from = new Date(Date.now() - Number(days) * 86_400_000).toISOString();
  const to = new Date().toISOString();
  const { data, loading, error } = useApiData<{
    totals: { grossCollectedIdr: number; commissionIdr: number; expensesIdr: number; netCashIdr: number };
    rows: ReportRow[];
  }>(`/admin/reports/summary?type=${tab}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);

  async function download() {
    setMessage('');
    try {
      const csv = await api.download(`/admin/reports/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&type=${tab}`);
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = `report-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click(); URL.revokeObjectURL(url);
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Export failed'); }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Insights</p><h1 className="mt-2 font-display text-4xl text-sapphire">Reports</h1><p className="mt-1 text-sm text-muted">Automated reporting derived from the append-only ledger.</p></div>
        <Button onClick={download}><Download size={15} aria-hidden="true" /> Export CSV</Button>
      </div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}
      <Card className="mb-5 p-5">
        <Field label="Period" htmlFor="report-period" className="max-w-xs">
          <Select id="report-period" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
          </Select>
        </Field>
      </Card>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Gross revenue" value={<span className="tabular">{formatIdr(data?.totals.grossCollectedIdr ?? 0)}</span>} />
        <StatCard label="Commission" value={<span className="tabular">{formatIdr(data?.totals.commissionIdr ?? 0)}</span>} />
        <StatCard label="Expenses" value={<span className="tabular">{formatIdr(data?.totals.expensesIdr ?? 0)}</span>} />
        <StatCard label="Net cash" value={<span className="tabular">{formatIdr(data?.totals.netCashIdr ?? 0)}</span>} hint="after payouts & expenses" />
      </div>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Report types">
        {tabs.map((t) => <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}
          className={tab === t.key ? 'rounded-pill border border-rose bg-rose px-4 py-2 text-sm font-semibold text-sapphire' : 'rounded-pill border border-hairline bg-surface px-4 py-2 text-sm font-medium text-muted hover:text-slate'}>{t.label}</button>)}
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div className="flex items-center gap-3"><FileBarChart size={20} className="text-rose-deep" aria-hidden="true" /><h2 className="font-display text-2xl text-sapphire">{tabs.find((t) => t.key === tab)?.label} report</h2></div>
          <Badge tone="rose">Live ledger data</Badge>
        </CardHeader>
        <CardBody className="overflow-hidden p-0">
          {error ? <p role="alert" className="p-6 text-sm text-red-700">{error}</p> : loading ? <div className="p-6"><Skeleton className="h-48" /></div> : (
            <DataTable columns={columns} rows={data?.rows ?? []} rowKey={(r) => r.id ?? r.code ?? r.description ?? 'row'} darkHeader emptyMessage="No records in this period." />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
