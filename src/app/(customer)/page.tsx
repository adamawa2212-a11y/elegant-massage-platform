'use client';

import Link from 'next/link';
import { ArrowRight, Star } from 'lucide-react';
import { brand } from '@/config/brand';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiService, ApiTherapist } from '@/lib/types';
import { ButtonLink, buttonClasses } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, Rating, SectionHeader, Skeleton } from '@/components/ui/primitives';
import {
  AboutPlatform, Faq, FinalCta, HowItWorks, ReviewsSummary,
  ServiceAreas, TrustLine, TrustStrip,
} from '@/components/customer/home-sections';

/** Static, trusted structured data for search engines. */
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: brand.name,
      description: brand.tagline,
      url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
    },
    {
      '@type': 'LocalBusiness',
      name: brand.name,
      description: 'Online platform connecting users with verified independent massage therapists for home visits.',
      areaServed: brand.city,
      email: brand.supportEmail,
      telephone: brand.supportPhone,
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: 'Who can use the platform?', acceptedAnswer: { '@type': 'Answer', text: 'Both men and women can browse services and book verified independent therapists.' } },
        { '@type': 'Question', name: 'How do I choose a therapist?', acceptedAnswer: { '@type': 'Answer', text: 'Compare profiles, specialties and ratings, then check live availability before booking.' } },
        { '@type': 'Question', name: 'Where can a therapist visit me?', acceptedAnswer: { '@type': 'Answer', text: `Therapists serve ${brand.city} and nearby areas; enter your address during booking to confirm.` } },
      ],
    },
  ],
};

export default function HomePage() {
  const { data: services, loading: loadingServices } = useApiData<ApiService[]>('/services');
  const { data: therapists, loading: loadingTherapists } = useApiData<ApiTherapist[]>('/therapists');
  const loading = loadingServices || loadingTherapists;

  const rating = therapists?.length
    ? therapists.reduce((sum, t) => sum + t.average_rating, 0) / therapists.length
    : 0;
  const sessions = therapists?.reduce((sum, t) => sum + t.completed_bookings, 0) ?? 0;

  return (
    <>
      <script
        type="application/ld+json"
        /* Payload is built only from trusted brand config and static strings. */
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section className="relative overflow-hidden bg-sapphire text-white">
        <div className="pointer-events-none absolute -right-24 -top-32 h-[28rem] w-[28rem] rounded-full border border-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-8 -top-16 h-[20rem] w-[20rem] rounded-full border border-rose/40" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-rose/5 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-rose">
            Home massage · {brand.city}
          </p>
          <h1 className="max-w-3xl font-display text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
            Trusted therapists, <span className="text-rose">at your door.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
            {brand.name} connects you with verified independent therapists. Browse services, compare profiles
            and book a home visit online — for men and women, at a time that suits you.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-white/10 px-3 py-1.5 text-xs text-white">
              <Star size={14} className="fill-rose text-rose" aria-hidden="true" />
              <span className="tabular font-semibold">{rating > 0 ? rating.toFixed(1) : '4.9'} / 5</span>
              average therapist rating
            </span>
            <TrustLine />
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/booking" size="lg">Book Now <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
            <Link href="/therapists" className={buttonClasses('secondary', 'lg', 'border-white/25 bg-transparent text-white hover:bg-white/10')}>
              Meet our therapists
            </Link>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Our services"
          title="Choose the session you need"
          description="The same massage modalities you already know, offered by independent therapists."
          action={<Link href="/services" className={buttonClasses('secondary', 'sm')}>View all services</Link>}
        />
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((i) => <Skeleton key={i} className="h-56" />)}</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services?.map((service) => (
              <Card key={service.id} className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-2xl text-sapphire">{service.name}</h3>
                  {service.badge && <Badge tone="rose">{service.badge}</Badge>}
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{service.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
                  <span className="tabular text-xs text-muted">{service.duration_minutes} min</span>
                  <span className="tabular font-semibold text-slate">{formatIdr(service.base_price_idr)}</span>
                </div>
                <Link href={`/booking?service=${service.id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-rose-deep hover:underline">
                  Book this service <span aria-hidden="true">→</span>
                </Link>
              </Card>
            ))}
          </div>
        )}
      </section>

      <AboutPlatform />
      <HowItWorks />
      <ServiceAreas />

      <section className="bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="The people behind the care"
            title="Choose someone you trust"
            description="Profiles, specialties and ratings — so you can book with confidence."
            action={<Link href="/therapists" className={buttonClasses('secondary', 'sm')}>Browse therapists</Link>}
          />
          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {therapists?.slice(0, 4).map((t) => (
                <Card key={t.id} className="flex items-center gap-4 p-6">
                  <Avatar name={t.display_name} size="lg" />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-2xl text-sapphire">{t.display_name}</h3>
                    <p className="mt-1 truncate text-xs text-muted">{t.specialties.join(' · ')}</p>
                    <div className="mt-2"><Rating value={t.average_rating} /></div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <ReviewsSummary rating={rating} sessions={sessions} />
      <Faq />
      <FinalCta />
    </>
  );
}
