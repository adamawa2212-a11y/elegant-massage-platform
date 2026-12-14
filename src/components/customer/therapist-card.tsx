import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import type { Therapist } from '@/data/mock';
import { Avatar, Price, Rating } from '@/components/ui/primitives';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { buttonClasses } from '@/components/ui/button';
import { formatDate, formatTime } from '@/lib/utils';

export interface TherapistCardProps {
  therapist: Therapist;
  selected?: boolean;
  onSelect?: (id: string) => void;
}

export function TherapistCard({ therapist, selected = false, onSelect }: TherapistCardProps) {
  return (
    <Card className={`flex h-full flex-col overflow-hidden p-6 ${selected ? 'ring-2 ring-rose' : ''}`}>
      <div className="flex items-start gap-4">
        <Avatar name={therapist.name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl text-sapphire">{therapist.name}</h3>
            {therapist.badge && <Badge tone="rose">{therapist.badge}</Badge>}
          </div>
          <p className="mt-1 text-xs text-muted">{therapist.experienceYears} years experience · {therapist.gender === 'F' ? 'Female' : 'Male'} therapist</p>
          <div className="mt-2"><Rating value={therapist.rating} count={therapist.reviews} /></div>
        </div>
      </div>

      <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-muted">{therapist.bio}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {therapist.specialty.map((s) => <Badge key={s} tone="sapphire">{s}</Badge>)}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">From</p>
          <Price amount={therapist.priceIdr} className="text-lg" />
        </div>
        <Badge tone={therapist.availableToday ? 'success' : 'neutral'} dot>
          {therapist.availableToday ? 'Available today' : 'Booked today'}
        </Badge>
      </div>

      <p className="tabular mt-3 flex items-center gap-1.5 text-xs text-muted">
        <Clock size={13} aria-hidden="true" /> Next slot: {formatDate(therapist.nextSlot)}, {formatTime(therapist.nextSlot)}
      </p>

      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(therapist.id)}
          aria-pressed={selected}
          className={`${buttonClasses(selected ? 'dark' : 'primary', 'md')} mt-5 w-full`}
        >
          {selected ? 'Selected' : 'Select Therapist'}
        </button>
      ) : (
        <Link href={`/therapists/${therapist.id}`} className={`${buttonClasses('primary', 'md')} mt-5 w-full`}>
          View profile <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </Card>
  );
}
