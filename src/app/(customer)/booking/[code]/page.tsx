'use client';

import { useParams } from 'next/navigation';
import { CheckCircle2, Clock, MapPin } from 'lucide-react';
import { brand } from '@/config/brand';
import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiBooking, ApiService } from '@/lib/types';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

export default function BookingConfirmationPage() {
  const params = useParams<{ code: string }>();
  const { user, ready } = useAuth();
  const { data: booking, loading } = useApiData<ApiBooking>(ready ? `/bookings/${params.code}` : null);
  const { data: services } = useApiData<ApiService[]>('/services');
  const serviceName = services?.find((s) => s.id === booking?.service_id)?.name ?? booking?.service_id;
  const price = booking ? Number((typeof booking.price_snapshot === 'string' ? JSON.parse(booking.price_snapshot) : booking.price_snapshot).totalIdr) : 0;

  if (!ready) return <Skeleton className="mx-auto mt-16 h-96 max-w-3xl" />;
  if (!user) return <div className="mx-auto max-w-3xl px-4 py-16 text-center"><h1 className="font-display text-3xl text-sapphire">Sign in to view this booking</h1><div className="mt-5"><ButtonLink href="/login">Sign in</ButtonLink></div></div>;
  if (loading || !booking) return <Skeleton className="mx-auto mt-16 h-96 max-w-3xl" />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <CheckCircle2 size={48} className="mx-auto text-emerald-600" aria-hidden="true" />
        <h1 className="mt-5 font-display text-4xl text-sapphire sm:text-5xl">Your session is confirmed</h1>
        <p className="mt-3 text-sm text-muted">We have sent the details to your phone. Your therapist will arrive fully equipped.</p>
      </div>

      <Card className="mt-10">
        <CardHeader className="flex-row items-center justify-between">
          <div><p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Booking code</p><p className="tabular mt-1 text-lg font-semibold text-sapphire">{booking.code}</p></div>
          <Badge tone={booking.payment?.status === 'PAID' ? 'success' : 'warning'} dot>{booking.payment?.status === 'PAID' ? 'Paid' : 'Awaiting payment'}</Badge>
        </CardHeader>
        <CardBody className="space-y-5">
          <div><p className="text-xs text-muted">Service</p><p className="font-display text-2xl text-sapphire">{serviceName}</p></div>
          <dl className="space-y-3 border-t border-hairline pt-5 text-sm">
            <div className="flex items-start justify-between gap-4"><dt className="flex items-center gap-1.5 text-muted"><Clock size={14} aria-hidden="true" /> When</dt><dd className="text-right text-slate">{formatDate(new Date(booking.scheduled_start).toISOString())}, {formatTime(new Date(booking.scheduled_start).toISOString())} WIB</dd></div>
            <div className="flex items-start justify-between gap-4"><dt className="flex items-center gap-1.5 text-muted"><MapPin size={14} aria-hidden="true" /> Where</dt><dd className="text-right text-slate">Your home · {brand.city}</dd></div>
          </dl>
          <div className="flex items-center justify-between border-t border-hairline pt-5"><span className="text-sm text-muted">Total paid</span><span className="tabular text-2xl font-semibold text-sapphire">{formatIdr(price)}</span></div>
          <ButtonLink href="/bookings" size="lg" className="w-full">View my bookings</ButtonLink>
          <p className="text-center text-xs text-muted">Need help? Contact {brand.supportEmail}</p>
        </CardBody>
      </Card>
    </div>
  );
}
