'use client';

import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Skeleton } from '@/components/ui/primitives';

interface PayoutRecord {
  id: string; batch_number: string; period_start: string; period_end: string;
  status: string; item_amount_idr: number; item_status: string; paid_at: string | null;
}
const tone: Record<string, BadgeTone> = { DRAFT: 'warning', APPROVED: 'sapphire', PAID: 'success' };

export default function TherapistPayoutsPage() {
  const { user, ready } = useAuth();
  const { data, loading } = useApiData<PayoutRecord[]>(ready && user?.roles.includes('THERAPIST') ? '/therapist/finance/payouts' : null);
  const next = (data ?? []).find((p) => p.status === 'APPROVED');
  const paid = (data ?? []).filter((p) => p.status === 'PAID');

  return (
    <div>
      <div className="mb-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Settlements</p><h1 className="mt-2 font-display text-4xl text-sapphire">Payouts</h1><p className="mt-1 text-sm text-muted">Weekly settlement records for completed sessions.</p></div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <StatCard label="Next payout" value={<span className="tabular">{formatIdr(next?.item_amount_idr ?? 0)}</span>} hint={next ? next.batch_number : 'Nothing approved'} />
        <StatCard label="Paid to date" value={<span className="tabular">{formatIdr(paid.reduce((s, p) => s + p.item_amount_idr, 0))}</span>} hint={`${paid.length} settlements`} />
      </div>
      <Card>
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Payout history</h2></CardHeader>
        <CardBody className="space-y-4">
          {loading ? <Skeleton className="h-40" /> : data?.length === 0 && <p className="text-sm text-muted">No payout records yet.</p>}
          {data?.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 rounded-input border border-hairline px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2"><span className="tabular font-semibold text-sapphire">{p.batch_number}</span><Badge tone={tone[p.status] ?? 'neutral'} dot>{p.status}</Badge></div>
                <p className="tabular mt-1 text-xs text-muted">{p.period_start.slice(0, 10)} → {p.period_end.slice(0, 10)}{p.paid_at ? ` · paid ${p.paid_at.slice(0, 10)}` : ''}</p>
              </div>
              <span className="tabular text-lg font-semibold">{formatIdr(p.item_amount_idr)}</span>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
