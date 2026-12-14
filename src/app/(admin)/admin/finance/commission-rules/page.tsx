'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Field, Input, Select } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/primitives';

interface RuleRow {
  id: string; name: string; fixed_fee_idr: number; percent_bps: number;
  effective_from: string; therapist_id: string | null; active: number;
}
const columns: readonly Column<RuleRow>[] = [
  { key: 'name', header: 'Rule', render: (r) => <span className="font-semibold text-slate">{r.name}</span> },
  { key: 'scope', header: 'Applies to', render: (r) => r.therapist_id ? <span className="tabular text-xs">{r.therapist_id}</span> : 'All therapists' },
  { key: 'fixed', header: 'Fixed fee', align: 'right', render: (r) => <span className="tabular">{formatIdr(r.fixed_fee_idr)}</span> },
  { key: 'percent', header: 'Percentage', align: 'right', render: (r) => <span className="tabular">{(r.percent_bps / 100).toFixed(1)}%</span> },
  { key: 'from', header: 'Effective', render: (r) => <span className="tabular text-xs">{r.effective_from.slice(0, 10)}</span> },
  { key: 'status', header: 'Status', render: (r) => <Badge tone={r.active ? 'success' : 'warning'} dot>{r.active ? 'ACTIVE' : 'INACTIVE'}</Badge> },
];

export default function CommissionRulesPage() {
  const { data: rules, loading, refresh } = useApiData<RuleRow[]>('/admin/finance/commission-rules');
  const [name, setName] = useState('');
  const [fixed, setFixed] = useState('15000');
  const [percent, setPercent] = useState('15');
  const [message, setMessage] = useState('');

  async function create() {
    setMessage('');
    try {
      await api.post('/admin/finance/commission-rules', {
        name, fixedFeeIdr: Number(fixed), percentBps: Math.round(Number(percent) * 100),
        effectiveFrom: new Date().toISOString(), therapistId: null,
      });
      setName(''); refresh();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not save rule'); }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Finance</p><h1 className="mt-2 font-display text-4xl text-sapphire">Commission rules</h1><p className="mt-1 text-sm text-muted">Fixed fee plus percentage, snapshotted at quote time.</p></div>
        <Button disabled><Plus size={15} aria-hidden="true" /> New rule</Button>
      </div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}
      <Card className="mb-5">
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Create a rule</h2></CardHeader>
        <CardBody>
          <div className="grid gap-4 md:grid-cols-4">
            <Field label="Rule name" htmlFor="rule-name"><Input id="rule-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Peak season" /></Field>
            <Field label="Applies to" htmlFor="rule-scope"><Select id="rule-scope" defaultValue="global"><option value="global">All therapists</option></Select></Field>
            <Field label="Fixed fee (IDR)" htmlFor="rule-fixed"><Input id="rule-fixed" className="tabular" inputMode="numeric" value={fixed} onChange={(e) => setFixed(e.target.value)} /></Field>
            <Field label="Percentage" htmlFor="rule-percent"><Input id="rule-percent" className="tabular" inputMode="numeric" value={percent} onChange={(e) => setPercent(e.target.value)} /></Field>
          </div>
          <div className="mt-4 flex justify-end"><Button onClick={create} disabled={!name}>Save rule</Button></div>
        </CardBody>
      </Card>
      {loading ? <Skeleton className="h-48" /> : <DataTable columns={columns} rows={rules ?? []} rowKey={(r) => r.id} darkHeader emptyMessage="No rules configured." />}
    </div>
  );
}
