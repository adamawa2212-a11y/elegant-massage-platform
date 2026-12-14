'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApiData } from '@/lib/use-api';
import type { ApiTherapist } from '@/lib/types';
import { ButtonLink } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { EmptyState, SectionHeader, Skeleton } from '@/components/ui/primitives';
import { TherapistCard } from '@/components/customer/therapist-card';

/** Adapt API rows to the presentational card contract. */
function toCardModel(t: ApiTherapist) {
  return {
    id: t.id, name: t.display_name, gender: t.gender, specialty: t.specialties,
    rating: t.average_rating, reviews: t.completed_bookings,
    experienceYears: t.years_experience, priceIdr: 285000, bio: t.bio,
    availableToday: t.status === 'ACTIVE', nextSlot: new Date().toISOString(),
    badge: t.average_rating >= 4.9 ? 'Top Rated' : undefined,
  };
}

export default function TherapistsPage() {
  const [query, setQuery] = useState('');
  const [gender, setGender] = useState('ANY');
  const [specialty, setSpecialty] = useState('ALL');
  const { data: therapists, loading, error } = useApiData<ApiTherapist[]>('/therapists');

  const specialties = useMemo(
    () => ['ALL', ...new Set((therapists ?? []).flatMap((t) => t.specialties))].sort(),
    [therapists],
  );

  const visible = (therapists ?? []).filter((t) => {
    const matchesQuery = `${t.display_name} ${t.specialties.join(' ')}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (gender === 'ANY' || t.gender === gender)
      && (specialty === 'ALL' || t.specialties.includes(specialty));
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeader eyebrow="Our team" title="Find your therapist" description="Filter by specialty and preference, then choose who you feel at ease with." action={<ButtonLink href="/booking" size="sm">Book Now</ButtonLink>} />

      <div className="mb-8 grid gap-4 rounded-card border border-hairline bg-surface p-5 shadow-elevated md:grid-cols-3">
        <Field label="Search" htmlFor="therapist-search" className="md:col-span-1">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input id="therapist-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or specialty" className="pl-9" />
          </div>
        </Field>
        <Field label="Preference" htmlFor="therapist-gender">
          <Select id="therapist-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="ANY">Any therapist</option><option value="F">Female</option><option value="M">Male</option>
          </Select>
        </Field>
        <Field label="Specialty" htmlFor="therapist-specialty">
          <Select id="therapist-specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
            {specialties.map((s) => <option key={s} value={s}>{s === 'ALL' ? 'All specialties' : s}</option>)}
          </Select>
        </Field>
      </div>

      {error && <p role="alert" className="mb-5 rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <p className="mb-5 text-sm text-muted">{loading ? 'Loading…' : `${visible.length} therapist${visible.length === 1 ? '' : 's'}`}</p>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-80" />)}</div>
      ) : visible.length === 0 ? (
        <EmptyState title="No match just yet" description="Try relaxing a filter — our team covers many specialties." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((t) => <TherapistCard key={t.id} therapist={toCardModel(t)} />)}
        </div>
      )}
    </div>
  );
}
