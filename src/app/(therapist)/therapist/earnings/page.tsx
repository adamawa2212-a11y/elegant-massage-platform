'use client';

import { Banknote, Percent, TrendingUp } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { Earning } from '@/lib/types';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { Skeleton } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

const columns: readonly Column<Earning>[] = [
  { key: 'date', header: 'Date', render: (e) => <span className="tabular">{formatDate(e.created_at)}</span> },
  { key: 'booking', header: 'Booking', render: (e) => <span className="tabular text-xs">{e.booking_id}</span> },
  { key: 'gross', header: 'Gross', align: 'right', render: (e) => <span className="tabular">{formatIdr(e.gross_idr)}</span> },
  { key: 'commission', header: 'Platform fee', align: 'right', render: (e) => <span className="tabular">{formatIdr(e.commission_idr)}</span> },
  { key: 'net', header: 'Your net', align: 'right', render: (e) => <span className="tabular font-semibold text-sapphire">{formatIdr(e.net_payable_idr)}</span> },
];

export default function TherapistEarningsPage() {
  const { user, ready } = useAuth();
  const { data, loading } = useApiData<Earning[]>(ready && user?.roles.includes('THERAPIST') ? '/therapist/finance/earnings' : null);
  const gross = (data ?? []).reduce((s, e) => s + e.gross_idr, 0);
  const commission = (data ?? []).reduce((s, e) => s + e.commission_idr, 0);
  const net = (data ?? []).reduce((s, e) => s + e.net_payable_idr, 0);

  return (
    <div>
      <div className="mb-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Finance</p><h1 className="mt-2 font-display text-4xl text-sapphire">Earnings</h1><p className="mt-1 text-sm text-muted">Commission is a fixed fee plus a percentage, snapshotted per booking.</p></div>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Gross" value={<span className="tabular">{formatIdr(gross)}</span>} icon={<TrendingUp size={18} />} />
        <StatCard label="Platform fee" value={<span className="tabular">{formatIdr(commission)}</span>} icon={<Percent size={18} />} />
        <StatCard label="Your net" value={<span className="tabular">{formatIdr(net)}</span>} icon={<Banknote size={18} />} />
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Earning history</h2></CardHeader>
        <CardBody className="overflow-hidden p-0">
          {loading ? <div className="p-6"><Skeleton className="h-40" /></div> : (
            <DataTable columns={columns} rows={data ?? []} rowKey={(e) => e.id} darkHeader emptyMessage="No earnings recorded yet." mobileCard={(e) => (
              <div><p className="tabular text-sm font-semibold text-slate">{formatDate(e.created_at)}</p><p className="tabular mt-1 text-xs text-muted">{e.booking_id}</p><div className="mt-2 flex justify-between text-xs"><span className="text-muted">Net</span><span className="tabular font-semibold">{formatIdr(e.net_payable_idr)}</span></div></div>
            )} />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
