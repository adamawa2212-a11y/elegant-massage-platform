'use client';

import { useAuth } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import type { ApiService } from '@/lib/types';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/primitives';
import { formatDate, formatTime } from '@/lib/utils';

interface Row { id: string; code: string; service_id: string; status: string; scheduled_start: number }
const tone: Record<string, BadgeTone> = { IN_PROGRESS: 'success', CONFIRMED: 'sapphire', COMPLETED: 'neutral', ASSIGNED: 'rose', CANCELLED: 'danger' };

export default function TherapistBookingsPage() {
  const { user, ready } = useAuth();
  const { data, loading } = useApiData<{ bookings: Row[] }>(ready && user?.roles.includes('THERAPIST') ? '/therapist/finance/summary' : null);
  const { data: services } = useApiData<ApiService[]>('/services');
  const nameOf = (id: string) => services?.find((s) => s.id === id)?.name ?? id;

  return (
    <div>
      <div className="mb-6"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">My schedule</p><h1 className="mt-2 font-display text-4xl text-sapphire">Bookings</h1><p className="mt-1 text-sm text-muted">Sessions assigned to you.</p></div>
      <Card>
        <CardHeader className="flex-row items-center justify-between"><h2 className="font-display text-2xl text-sapphire">Assigned sessions</h2><span className="tabular text-xs text-muted">{data?.bookings.length ?? 0} recent</span></CardHeader>
        <CardBody className="space-y-4">
          {loading ? <Skeleton className="h-40" /> : data?.bookings.length === 0 && <p className="text-sm text-muted">No sessions assigned yet.</p>}
          {data?.bookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-input border border-hairline px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2"><p className="font-display text-xl text-sapphire">{nameOf(b.service_id)}</p><Badge tone={tone[b.status] ?? 'neutral'} dot>{b.status.replace('_', ' ')}</Badge></div>
                <p className="tabular mt-1 text-xs text-muted">{b.code}</p>
              </div>
              <p className="tabular text-sm text-slate">{formatDate(new Date(b.scheduled_start).toISOString())}, {formatTime(new Date(b.scheduled_start).toISOString())} WIB</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
