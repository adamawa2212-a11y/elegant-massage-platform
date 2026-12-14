'use client';

import Link from 'next/link';
import { CalendarDays, CheckCircle2, Star, WalletCards } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiService } from '@/lib/types';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { Avatar, Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

interface Summary {
  therapist: string; rating: number; completedBookings: number;
  grossIdr: number; commissionIdr: number; netIdr: number; nextPayoutIdr: number;
  bookings: Array<{ id: string; code: string; service_id: string; status: string; scheduled_start: number }>;
}

export default function TherapistDashboardPage() {
  const { user, ready } = useAuth();
  const { data, loading } = useApiData<Summary>(ready && user?.roles.includes('THERAPIST') ? '/therapist/finance/summary' : null);
  const { data: services } = useApiData<ApiService[]>('/services');
  const nameOf = (id: string) => services?.find((s) => s.id === id)?.name ?? id;

  if (!ready) return <Skeleton className="h-96" />;
  if (!user?.roles.includes('THERAPIST')) return (
    <div className="rounded-card border border-hairline bg-surface p-10 text-center">
      <h1 className="font-display text-3xl text-sapphire">Therapist access required</h1>
      <p className="mt-2 text-sm text-muted">Sign in with your partner account to see your schedule and earnings.</p>
      <div className="mt-5"><ButtonLink href="/therapist/login">Sign in</ButtonLink></div>
    </div>
  );
  if (loading || !data) return <Skeleton className="h-96" />;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={data.therapist} size="lg" />
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Therapist portal</p><h1 className="mt-1 font-display text-3xl text-sapphire">Hello, {data.therapist.split(' ')[0]}</h1><div className="mt-1 text-sm text-muted">★ {Number(data.rating).toFixed(1)} · {data.completedBookings} completed sessions</div></div>
        </div>
        <ButtonLink href="/therapist/schedule" size="sm">Update availability</ButtonLink>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sessions completed" value={String(data.completedBookings)} icon={<CheckCircle2 size={18} />} />
        <StatCard label="Gross earnings" value={<span className="tabular">{formatIdr(data.grossIdr)}</span>} icon={<CalendarDays size={18} />} />
        <StatCard label="Your net" value={<span className="tabular">{formatIdr(data.netIdr)}</span>} icon={<Star size={18} />} hint="after platform fee" />
        <StatCard label="Next payout" value={<span className="tabular">{formatIdr(data.nextPayoutIdr)}</span>} icon={<WalletCards size={18} />} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><h2 className="font-display text-2xl text-sapphire">Your recent sessions</h2><Link href="/therapist/bookings" className="text-xs font-semibold text-rose-deep hover:underline">View all</Link></CardHeader>
          <CardBody className="space-y-4">
            {data.bookings.length === 0 && <p className="text-sm text-muted">No sessions assigned yet.</p>}
            {data.bookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4 last:border-0 last:pb-0">
                <div><p className="text-sm font-semibold text-slate">{nameOf(b.service_id)}</p><p className="tabular text-xs text-muted">{b.code}</p></div>
                <div className="flex items-center gap-3"><span className="tabular text-sm text-slate">{formatTime(new Date(b.scheduled_start).toISOString())}</span><Badge tone={b.status === 'COMPLETED' ? 'neutral' : 'sapphire'}>{b.status.replace('_', ' ')}</Badge></div>
              </div>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Quick actions</h2></CardHeader>
          <CardBody className="grid gap-3">
            <ButtonLink href="/therapist/schedule" variant="secondary">Open schedule</ButtonLink>
            <ButtonLink href="/therapist/earnings" variant="secondary">View earnings</ButtonLink>
            <ButtonLink href="/therapist/payouts" variant="secondary">Payout history</ButtonLink>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
