'use client';

import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { useApiData } from '@/lib/use-api';
import { isAuthenticated } from '@/components/providers/auth-provider';
import { formatIdr } from '@/lib/utils';
import type { ApiBooking, ApiService } from '@/lib/types';
import { ButtonLink } from '@/components/ui/button';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState, SectionHeader, Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

const toneByStatus: Record<string, BadgeTone> = {
  PENDING_PAYMENT: 'warning', CONFIRMED: 'sapphire', ASSIGNED: 'rose',
  IN_PROGRESS: 'success', COMPLETED: 'neutral', CANCELLED: 'danger',
};

function priceOf(booking: ApiBooking) {
  const snapshot = typeof booking.price_snapshot === 'string' ? JSON.parse(booking.price_snapshot) : booking.price_snapshot;
  return Number(snapshot?.totalIdr ?? 0);
}

export default function MyBookingsPage() {
  const authed = isAuthenticated();
  const { data: bookings, loading, error } = useApiData<ApiBooking[]>(authed ? '/bookings' : null);
  const { data: services } = useApiData<ApiService[]>('/services');
  const nameOf = (id: string) => services?.find((s) => s.id === id)?.name ?? id;

  const columns: readonly Column<ApiBooking>[] = [
    { key: 'code', header: 'Booking', render: (b) => <span className="tabular font-semibold text-sapphire">{b.code}</span> },
    { key: 'service', header: 'Service', render: (b) => nameOf(b.service_id) },
    { key: 'when', header: 'When', render: (b) => <span className="tabular text-sm">{formatDate(new Date(b.scheduled_start).toISOString())} · {formatTime(new Date(b.scheduled_start).toISOString())}</span> },
    { key: 'status', header: 'Status', render: (b) => <Badge tone={toneByStatus[b.status] ?? 'neutral'} dot>{b.status.replace('_', ' ')}</Badge> },
    { key: 'amount', header: 'Amount', align: 'right', render: (b) => <span className="tabular font-semibold text-slate">{formatIdr(priceOf(b))}</span> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeader eyebrow="Your schedule" title="My bookings" description="Manage upcoming sessions and revisit your past rituals." action={<ButtonLink href="/booking" size="sm">Book another</ButtonLink>} />

      {!authed ? (
        <EmptyState title="Sign in to see your bookings" description="Use your phone number to receive a secure one-time code." icon={<CalendarDays size={28} />} action={<ButtonLink href="/login">Sign in</ButtonLink>} />
      ) : loading ? (
        <div className="space-y-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : error ? (
        <p role="alert" className="rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : !bookings?.length ? (
        <EmptyState title="Nothing booked yet" icon={<CalendarDays size={28} />} action={<ButtonLink href="/booking">Book Now</ButtonLink>} />
      ) : (
        <DataTable columns={columns} rows={bookings} rowKey={(b) => b.id} mobileCard={(b) => (
          <div><div className="flex items-start justify-between gap-2"><span className="tabular font-semibold text-sapphire">{b.code}</span><Badge tone={toneByStatus[b.status] ?? 'neutral'}>{b.status.replace('_', ' ')}</Badge></div><p className="mt-1 text-sm text-slate">{nameOf(b.service_id)}</p><p className="tabular mt-1 text-xs text-muted">{formatDate(new Date(b.scheduled_start).toISOString())}, {formatTime(new Date(b.scheduled_start).toISOString())} WIB</p><div className="mt-3 tabular text-right font-semibold">{formatIdr(priceOf(b))}</div></div>
        )} />
      )}
      <p className="mt-4 text-xs text-muted">Need to change something? <Link href="/login" className="text-rose-deep hover:underline">Manage your account</Link></p>
    </div>
  );
}
