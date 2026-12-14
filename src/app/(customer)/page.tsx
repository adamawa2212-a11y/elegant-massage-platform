'use client';

import Link from 'next/link';
import { ArrowRight, CalendarCheck, HeartHandshake, ShieldCheck } from 'lucide-react';
import { brand } from '@/config/brand';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiService, ApiTherapist } from '@/lib/types';
import { ButtonLink, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, Rating, SectionHeader, Skeleton } from '@/components/ui/primitives';

export default function HomePage() {
  const { data: services, loading: loadingServices } = useApiData<ApiService[]>('/services');
  const { data: therapists, loading: loadingTherapists } = useApiData<ApiTherapist[]>('/therapists');
  const loading = loadingServices || loadingTherapists;

  return (
    <>
      <section className="relative overflow-hidden bg-sapphire text-white">
        <div className="pointer-events-none absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-8 -top-16 h-[20rem] w-[20rem] rounded-full border border-rose/40" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-rose">Premium home massage in {brand.city}</p>
          <h1 className="max-w-3xl font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">Wellness, delivered to <span className="text-rose">your door.</span></h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{brand.tagline}. Choose your modality, pick a trusted therapist and relax — we bring everything to you.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/booking" size="lg">Book Now <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
            <Link href="/therapists" className={buttonClasses('secondary', 'lg', 'border-white/25 bg-transparent text-white hover:bg-white/10')}>Meet our therapists</Link>
          </div>
          <div className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-white/10 pt-6">
            {[{ icon: ShieldCheck, label: 'Vetted therapists' }, { icon: CalendarCheck, label: 'Easy scheduling' }, { icon: HeartHandshake, label: 'Care at home' }].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-white/75"><Icon size={18} className="text-rose" aria-hidden="true" /> {label}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Our modalities" title="A ritual for every rhythm" description="Each session is tailored to your body, your pace and your space." action={<Link href="/services" className={buttonClasses('secondary', 'sm')}>View all services</Link>} />
        {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-56" />)}</div> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services?.slice(0, 3).map((service) => (
              <Card key={service.id} className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-3"><h3 className="font-display text-2xl text-sapphire">{service.name}</h3>{service.badge && <Badge tone="rose">{service.badge}</Badge>}</div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{service.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4"><span className="tabular text-xs text-muted">{service.duration_minutes} min</span><span className="tabular font-semibold text-slate">{formatIdr(service.base_price_idr)}</span></div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader eyebrow="The people behind the care" title="Choose someone you trust" description="Profiles, specialties and real reviews — so you can book with confidence." action={<Link href="/therapists" className={buttonClasses('secondary', 'sm')}>Browse therapists</Link>} />
          {loading ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-32" />)}</div> : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {therapists?.slice(0, 3).map((t) => (
                <Card key={t.id} className="flex items-center gap-4 p-6">
                  <Avatar name={t.display_name} size="lg" />
                  <div><h3 className="font-display text-2xl text-sapphire">{t.display_name}</h3><p className="mt-1 text-xs text-muted">{t.specialties.join(' · ')}</p><div className="mt-2"><Rating value={t.average_rating} /></div></div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-card bg-rose-wash px-8 py-12 md:flex-row md:items-center">
          <div><h2 className="font-display text-4xl text-sapphire">Ready to unwind?</h2><p className="mt-2 text-sm text-slate">Book your first home session in under two minutes.</p></div>
          <ButtonLink href="/booking" size="lg">Book Now</ButtonLink>
        </div>
      </section>
    </>
  );
}
