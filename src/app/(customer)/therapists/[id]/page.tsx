'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, Star } from 'lucide-react';
import { useApiData } from '@/lib/use-api';
import { formatIdr, formatDate, formatTime } from '@/lib/utils';
import type { ApiReview, ApiSlot, ApiTherapist } from '@/lib/types';
import { ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, Rating, SectionHeader, Skeleton } from '@/components/ui/primitives';

export default function TherapistDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data: therapist, loading } = useApiData<ApiTherapist>(`/therapists/${id}`);
  const { data: slots } = useApiData<ApiSlot[]>(`/therapists/${id}/availability?duration=60`);
  const { data: reviews } = useApiData<ApiReview[]>(`/therapists/${id}/reviews`);

  if (loading || !therapist) return <div className="mx-auto max-w-5xl px-4 py-12"><Skeleton className="h-96" /></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Link href="/therapists" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-slate"><ArrowLeft size={16} aria-hidden="true" /> All therapists</Link>

      <Card className="overflow-hidden">
        <div className="bg-sapphire px-6 py-10 text-white sm:px-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <Avatar name={therapist.display_name} size="xl" className="border-white/20" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3"><h1 className="font-display text-4xl sm:text-5xl">{therapist.display_name}</h1>{therapist.average_rating >= 4.9 && <Badge tone="rose">Top Rated</Badge>}</div>
              <p className="mt-2 text-sm text-white/65">{therapist.years_experience} years experience · {therapist.gender === 'F' ? 'Female' : 'Male'} therapist</p>
              <div className="mt-3"><Rating value={therapist.average_rating} count={therapist.completed_bookings} /></div>
            </div>
            <div className="text-right"><p className="text-xs text-white/55">Vetted partner</p><p className="mt-1 text-sm text-white">Available for home visits</p></div>
          </div>
        </div>
        <CardBody>
          <p className="text-sm leading-relaxed text-muted">{therapist.bio}</p>
          <div className="mt-5 flex flex-wrap gap-2">{therapist.specialties.map((s) => <Badge key={s} tone="sapphire">{s}</Badge>)}</div>
          <div className="mt-6"><ButtonLink href={`/booking?therapist=${therapist.id}`} size="lg">Select Therapist</ButtonLink></div>
        </CardBody>
      </Card>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Live availability</h2></CardHeader>
          <CardBody>
            <p className="mb-4 flex items-center gap-2 text-sm text-muted"><Clock size={15} aria-hidden="true" /> Next 7 days · times in WIB</p>
            <div className="grid grid-cols-3 gap-2">
              {slots?.slice(0, 9).map((slot) => (
                <Link key={slot.start} href="/booking" className="tabular rounded-input border border-hairline bg-surface px-3 py-2.5 text-center text-xs font-semibold text-slate hover:border-rose hover:bg-rose-wash">
                  {formatDate(slot.start)}<br />{formatTime(slot.start)}
                </Link>
              ))}
              {slots?.length === 0 && <p className="col-span-3 text-sm text-muted">No slots available in this window.</p>}
            </div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Client reviews</h2></CardHeader>
          <CardBody className="space-y-5">
            {reviews?.length === 0 && <p className="text-sm text-muted">No reviews yet.</p>}
            {reviews?.map((review) => (
              <div key={review.id} className="border-b border-hairline pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate">Verified client</p><span className="flex items-center gap-1 text-rose-deep">{Array.from({ length: review.rating }, (_, i) => <Star key={i} size={12} className="fill-rose" aria-hidden="true" />)}</span></div>
                {review.comment && <p className="mt-2 text-sm text-muted">{review.comment}</p>}
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="mt-10">
        <SectionHeader eyebrow="More of the team" title="Other specialists" />
        <p className="text-sm text-muted">Browse the full team on our <Link href="/therapists" className="text-rose-deep hover:underline">therapists page</Link>.</p>
      </div>
    </div>
  );
}
