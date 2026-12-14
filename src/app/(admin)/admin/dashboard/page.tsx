'use client';

import Link from 'next/link';
import { Banknote, CalendarDays, Percent, Users } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { DashboardSummary } from '@/lib/types';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ButtonLink, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

const tone: Record<string, BadgeTone> = {
  IN_PROGRESS: 'success', CONFIRMED: 'sapphire', ASSIGNED: 'rose',
  COMPLETED: 'neutral', CANCELLED: 'danger', PENDING_PAYMENT: 'warning',
};

const columns: readonly Column<DashboardSummary['recentBookings'][number]>[] = [
  { key: 'code', header: 'Code', render: (b) => <span className="tabular font-semibold text-sapphire">{b.code}</span> },
  { key: 'customer', header: 'Customer', render: (b) => b.customer_id },
  { key: 'when', header: 'When', render: (b) => <span className="tabular">{formatDate(new Date(b.scheduled_start).toISOString())} · {formatTime(new Date(b.scheduled_start).toISOString())}</span> },
  { key: 'status', header: 'Status', render: (b) => <Badge tone={tone[b.status] ?? 'neutral'} dot>{b.status.replace('_', ' ')}</Badge> },
];

export default function AdminDashboardPage() {
  const { user, ready } = useAuth();
  const { data, loading, error } = useApiData<DashboardSummary>(ready && user ? '/admin/dashboard/summary' : null);

  if (!ready) return <Skeleton className="h-96" />;
  if (!user) return (
    <div className="rounded-card border border-hairline bg-surface p-10 text-center">
      <h1 className="font-display text-3xl text-sapphire">Staff access required</h1>
      <p className="mt-2 text-sm text-muted">Sign in to view your operations dashboard.</p>
      <div className="mt-5"><ButtonLink href="/admin/login">Sign in</ButtonLink></div>
    </div>
  );
  if (error) return <p role="alert" className="rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (loading || !data) return <Skeleton className="h-96" />;

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Operations overview</p>
          <h1 className="mt-2 font-display text-4xl text-sapphire">Good day, {user.name.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-muted">Live view of bookings, revenue and team performance.</p>
        </div>
        <Link href="/admin/reports" className={buttonClasses('secondary', 'sm')}>View reports</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings (30d)" value={String(data.bookings)} icon={<CalendarDays size={18} />} />
        <StatCard label="Gross revenue" value={<span className="tabular">{formatIdr(data.grossCollectedIdr)}</span>} icon={<Banknote size={18} />} />
        <StatCard label="Commission" value={<span className="tabular">{formatIdr(data.commissionIdr)}</span>} icon={<Percent size={18} />} hint="platform share" />
        <StatCard label="Active therapists" value={String(data.activeTherapists)} icon={<Users size={18} />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div><h2 className="font-display text-2xl text-sapphire">Recent bookings</h2><p className="text-xs text-muted">Latest activity</p></div>
            <Link href="/admin/bookings" className={buttonClasses('ghost', 'sm')}>View all</Link>
          </CardHeader>
          <CardBody className="overflow-hidden p-0">
            <DataTable columns={columns} rows={data.recentBookings} rowKey={(b) => b.id} darkHeader emptyMessage="No bookings yet." />
          </CardBody>
        </Card>
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Top therapists</h2><p className="text-xs text-muted">By accrued revenue</p></CardHeader>
          <CardBody className="space-y-4">
            {data.topTherapists.length === 0 && <p className="text-sm text-muted">No earnings recorded yet.</p>}
            {data.topTherapists.map((row, index) => (
              <div key={row.id} className="flex items-center justify-between gap-3 border-b border-hairline pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="tabular flex h-8 w-8 items-center justify-center rounded-pill bg-rose-wash text-xs font-bold text-slate">{index + 1}</span>
                  <div><p className="text-sm font-semibold text-slate">{row.therapist}</p><p className="tabular text-xs text-muted">{row.bookings} sessions · ★ {Number(row.rating).toFixed(1)}</p></div>
                </div>
                <span className="tabular text-sm font-semibold text-sapphire">{formatIdr(Number(row.revenue_idr))}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
