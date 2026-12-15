import Link from 'next/link';
import {
  BadgeCheck, CalendarClock, ChevronDown, Clock3, HeartHandshake,
  LockKeyhole, MapPin, ShieldCheck, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { brand } from '@/config/brand';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ButtonLink, buttonClasses } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/primitives';

/** Static trust signals — no new services, no API changes. */
const trustItems: readonly { icon: LucideIcon; title: string; description: string }[] = [
  { icon: BadgeCheck, title: 'Verified therapists', description: 'Every profile is reviewed before it goes live.' },
  { icon: LockKeyhole, title: 'Private & secure', description: 'Your booking details stay between you and your therapist.' },
  { icon: Wallet, title: 'Transparent pricing', description: 'The price you see at checkout is the price you pay.' },
  { icon: CalendarClock, title: 'Book any time', description: 'Choose a slot that fits your day, online in minutes.' },
];

export function TrustStrip() {
  return (
    <section aria-label="Why book with us" className="border-b border-hairline bg-surface">
      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {trustItems.map(({ icon: Icon, title, description }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-button bg-rose-wash text-rose-deep">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AboutPlatform() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="relative flex min-h-72 items-center justify-center overflow-hidden rounded-card bg-sapphire">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-rose/40" aria-hidden="true" />
          <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
          <p className="relative px-8 text-center font-display text-5xl leading-tight text-white sm:text-6xl">
            Care that comes <span className="text-rose">to you.</span>
          </p>
          <Badge tone="rose" className="absolute bottom-5 right-5">Independent therapists</Badge>
        </div>
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">About the platform</p>
          <h2 className="font-display text-4xl text-sapphire sm:text-5xl">A simpler way to book trusted therapists</h2>
          <p className="mt-5 text-sm leading-relaxed text-muted">
            {brand.name} is an online platform that connects you with verified independent therapists. Browse
            available services, compare profiles and book a home visit — without phone calls or guesswork.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Open to men and women. You choose the therapist, the time and the location. We keep the process
            clear from first search to confirmed appointment.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Badge tone="sapphire">For men & women</Badge>
            <Badge tone="sapphire">At your location</Badge>
            <Badge tone="sapphire">You choose the therapist</Badge>
          </div>
          <div className="mt-7">
            <Link href="/therapists" className={buttonClasses('primary', 'md')}>Meet the therapists</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const steps = [
  { number: '01', title: 'Browse services', description: 'See the available massage modalities, duration and price up front.', href: '/services', action: 'View services' },
  { number: '02', title: 'Choose a therapist', description: 'Compare profiles, specialties, ratings and live availability.', href: '/therapists', action: 'Browse therapists' },
  { number: '03', title: 'Book your visit', description: 'Pick a time and address, then confirm your appointment online.', href: '/booking', action: 'Start booking' },
];

export function HowItWorks() {
  return (
    <section className="bg-surface py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="How it works" title="Three steps to your session" description="No calls, no back-and-forth. Everything happens online." />
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.number} className="flex flex-col p-6">
              <span className="font-display text-5xl text-rose">{step.number}</span>
              <h3 className="mt-4 font-display text-2xl text-sapphire">{step.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{step.description}</p>
              <Link href={step.href} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-rose-deep hover:underline">
                {step.action} <span aria-hidden="true">→</span>
              </Link>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

const areas = ['City centre', 'Central districts', 'Northern districts', 'Southern districts', 'Western districts', 'Eastern districts'];

export function ServiceAreas() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-2">
        <MapPin size={18} className="text-rose-deep" aria-hidden="true" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Service area</span>
      </div>
      <h2 className="mt-3 font-display text-4xl text-sapphire">Available across {brand.city}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Therapists travel to homes, apartments and hotels in {brand.city} and nearby areas. Enter your address
        during booking to confirm availability.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {areas.map((area) => <Badge key={area} tone="neutral">{area}</Badge>)}
      </div>
    </section>
  );
}

export function ReviewsSummary({ rating, sessions }: { rating: number; sessions: number }) {
  return (
    <section className="bg-surface py-20">
      <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Community trust</p>
        <h2 className="mt-3 font-display text-4xl text-sapphire">Rated by the people we serve</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div>
            <p className="font-display text-6xl text-sapphire">★ {rating.toFixed(1)}</p>
            <p className="mt-2 text-sm text-muted">Average therapist rating</p>
          </div>
          <div>
            <p className="tabular font-display text-6xl text-sapphire">{sessions.toLocaleString('id-ID')}+</p>
            <p className="mt-2 text-sm text-muted">Sessions completed</p>
          </div>
          <div>
            <p className="tabular font-display text-6xl text-sapphire">100%</p>
            <p className="mt-2 text-sm text-muted">Verified profiles</p>
          </div>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-muted">
          <HeartHandshake size={15} aria-hidden="true" /> Ratings come from completed bookings on the platform.
        </p>
      </div>
    </section>
  );
}

const faqs = [
  { q: 'Who can use the platform?', a: 'Both men and women can browse services and book verified independent therapists through the platform.' },
  { q: 'How do I choose a therapist?', a: 'Open a therapist profile to see their specialties, experience and ratings, then check their live availability before booking.' },
  { q: 'Is the price shown final?', a: 'Yes. The total is calculated at checkout and stored with your booking, so later pricing changes never affect an existing reservation.' },
  { q: 'Where can a therapist visit me?', a: 'Therapists currently serve the listed areas. Enter your address during booking to confirm whether it is covered.' },
  { q: 'Can I change or cancel a booking?', a: 'You can request changes or cancel from your bookings page. Refund eligibility depends on how close you are to the session time.' },
  { q: 'How is my privacy protected?', a: 'Your address and contact details are only shared with the therapist assigned to your booking, and never shown publicly.' },
];

export function Faq() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6">
      <SectionHeader eyebrow="Good to know" title="Frequently asked questions" />
      <div className="divide-y divide-hairline rounded-card border border-hairline bg-surface px-6 shadow-elevated">
        {faqs.map((item) => (
          <details key={item.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate marker:hidden">
              {item.q}
              <ChevronDown size={16} className="shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-3 pr-8 text-sm leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-6 rounded-card bg-rose-wash px-8 py-12 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-4xl text-sapphire">Ready to book?</h2>
          <p className="mt-2 text-sm text-slate">Find a verified therapist and choose a time that suits you.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/booking" size="lg">Book Now</ButtonLink>
          <Link href="/therapists" className={buttonClasses('secondary', 'lg')}>Browse therapists</Link>
        </div>
      </div>
    </section>
  );
}

/** SEO helper: evidence line used near the hero without inventing review quotes. */
export function TrustLine() {
  return (
    <p className="flex items-center gap-2 text-xs text-white/70">
      <Clock3 size={14} className="text-rose" aria-hidden="true" />
      Online booking · verified profiles · clear pricing
    </p>
  );
}
