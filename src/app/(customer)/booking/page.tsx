'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/components/providers/auth-provider';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { ApiQuote, ApiService, ApiTherapist } from '@/lib/types';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Badge } from '@/components/ui/badge';
import { Avatar, SectionHeader, Skeleton } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const steps = ['Service', 'Date & time', 'Location', 'Preference'];
const dates = ['2026-12-20', '2026-12-21', '2026-12-22'];
const times = ['09:00', '10:30', '13:00', '15:30'];

export default function BookingPage() {
  const router = useRouter();
  const { data: services, loading: loadingServices } = useApiData<ApiService[]>('/services');
  const { data: therapists, loading: loadingTherapists } = useApiData<ApiTherapist[]>('/therapists');
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState('');
  const [therapistId, setTherapistId] = useState('');
  const [date, setDate] = useState(dates[0]);
  const [time, setTime] = useState(times[0]);
  const [gender, setGender] = useState('ANY');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Jakarta');
  const [note, setNote] = useState('');
  const [quote, setQuote] = useState<ApiQuote | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const scheduledStart = useMemo(() => new Date(`${date}T${time}:00+07:00`).toISOString(), [date, time]);
  const service = services?.find((s) => s.id === serviceId);
  const therapist = therapists?.find((t) => t.id === therapistId);

  useEffect(() => {
    if (!services?.length || !serviceId) return;
    let active = true;
    api.post<ApiQuote>('/bookings/quote', { serviceId, addOnIds: [], therapistId: therapistId || null, scheduledStart })
      .then((q) => { if (active) { setQuote(q); setError(''); } })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not price this session'); });
    return () => { active = false; };
  }, [services, serviceId, therapistId, scheduledStart]);

  useEffect(() => {
    if (services?.length && !serviceId) setServiceId(services[0].id);
    if (therapists?.length && !therapistId) setTherapistId(therapists[0].id);
  }, [services, therapists, serviceId, therapistId]);

  async function submit() {
    if (!isAuthenticated()) { router.push('/login'); return; }
    if (!quote) return;
    setBusy(true); setError('');
    try {
      const created = await api.post<{ code: string; payment: { providerOrderId: string } }>('/bookings', {
        serviceId, addOnIds: [], therapistId: therapistId || null, scheduledStart,
        address, city, latitude: -6.2, longitude: 106.8, note,
        idempotencyKey: crypto.randomUUID(),
      });
      await api.post(`/dev/payments/${created.payment.providerOrderId}/settle`);
      router.push(`/booking/${created.code}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create booking');
    } finally { setBusy(false); }
  }

  if (loadingServices || loadingTherapists) return <div className="mx-auto max-w-6xl px-4 py-14"><Skeleton className="h-96" /></div>;

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <SectionHeader eyebrow="Home visit" title="Book your session" description="Four short steps, then we take care of the rest." />
      {error && <p role="alert" className="mb-5 rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <ol className="mb-8 flex flex-wrap gap-2" aria-label="Booking progress">
        {steps.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <button type="button" onClick={() => setStep(index)} aria-current={step === index ? 'step' : undefined}
              className={cn('flex items-center gap-2 rounded-pill border px-4 py-2 text-xs font-semibold', index === step ? 'border-rose bg-rose text-sapphire' : 'border-hairline bg-surface text-muted')}>
              <span className={cn('tabular flex h-5 w-5 items-center justify-center rounded-pill text-[10px]', index < step ? 'bg-sapphire text-white' : 'bg-canvas')}>
                {index < step ? <Check size={12} aria-hidden="true" /> : index + 1}
              </span>
              {label}
            </button>
            {index < steps.length - 1 && <ChevronRight size={14} className="text-muted/50" aria-hidden="true" />}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">{steps[step]}</h2><p className="text-sm text-muted">Step {step + 1} of {steps.length}</p></CardHeader>
          <CardBody className="space-y-5">
            {step === 0 && <>
              <Field label="Massage service" htmlFor="booking-service">
                <Select id="booking-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
                  {services?.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.duration_minutes} min</option>)}
                </Select>
              </Field>
              <p className="text-sm leading-relaxed text-muted">{service?.description}</p>
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate">Preferred therapist</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {therapists?.slice(0, 4).map((t) => (
                    <button key={t.id} type="button" onClick={() => setTherapistId(t.id)} aria-pressed={therapistId === t.id}
                      className={cn('flex items-center gap-3 rounded-input border p-3 text-left', therapistId === t.id ? 'border-rose bg-rose-wash' : 'border-hairline bg-surface hover:border-rose')}>
                      <Avatar name={t.display_name} size="sm" />
                      <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate">{t.display_name}</span><span className="block truncate text-xs text-muted">{t.specialties[0]}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            </>}

            {step === 1 && <>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate">Select a date</p>
              <div className="grid grid-cols-3 gap-3">
                {dates.map((d) => <button key={d} type="button" onClick={() => setDate(d)} aria-pressed={date === d}
                  className={cn('tabular rounded-input border px-3 py-3 text-sm font-semibold', date === d ? 'border-rose bg-rose text-sapphire' : 'border-hairline bg-surface text-slate hover:border-rose')}>{d}</button>)}
              </div>
              <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-slate">Available times (WIB)</p>
              <div className="grid grid-cols-4 gap-3">
                {times.map((t) => <button key={t} type="button" onClick={() => setTime(t)} aria-pressed={time === t}
                  className={cn('tabular rounded-input border px-3 py-3 text-sm font-semibold', time === t ? 'border-rose bg-rose text-sapphire' : 'border-hairline bg-surface text-slate hover:border-rose')}>{t}</button>)}
              </div>
            </>}

            {step === 2 && <>
              <Field label="Full address" htmlFor="booking-address"><Textarea id="booking-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, house number, landmark" /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="City" htmlFor="booking-city"><Input id="booking-city" value={city} onChange={(e) => setCity(e.target.value)} /></Field>
                <Field label="Notes for your therapist" htmlFor="booking-notes"><Input id="booking-notes" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
              </div>
              <Badge tone="rose">Home visit · {service?.duration_minutes ?? 60} min session</Badge>
            </>}

            {step === 3 && <>
              <Field label="Therapist preference" htmlFor="booking-gender">
                <Select id="booking-gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="ANY">No preference</option><option value="F">Female therapist</option><option value="M">Male therapist</option>
                </Select>
              </Field>
              <p className="text-sm text-muted">We will honour your preference where possible. You have selected <strong className="text-slate">{therapist?.display_name}</strong>.</p>
            </>}

            <div className="flex items-center justify-between border-t border-hairline pt-5">
              <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ChevronLeft size={15} aria-hidden="true" /> Back</Button>
              {step < steps.length - 1
                ? <Button onClick={() => setStep((s) => s + 1)}>Continue <ChevronRight size={15} aria-hidden="true" /></Button>
                : <Button onClick={submit} disabled={busy || !quote}>{busy ? 'Confirming…' : 'Confirm & pay'}</Button>}
            </div>
          </CardBody>
        </Card>

        <Card className="h-fit">
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Your summary</h2></CardHeader>
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3"><Avatar name={therapist?.display_name ?? 'Therapist'} size="md" /><div><p className="text-sm font-semibold text-slate">{therapist?.display_name}</p><p className="text-xs text-muted">Your therapist</p></div></div>
            <dl className="space-y-3 border-t border-hairline pt-4 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Service</dt><dd className="text-right font-medium text-slate">{service?.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Duration</dt><dd className="tabular text-slate">{service?.duration_minutes} min</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">When</dt><dd className="text-right text-slate">{date}, {time} WIB</dd></div>
            </dl>
            <div className="flex items-center justify-between border-t border-hairline pt-4">
              <span className="text-sm text-muted">Total</span><span className="tabular text-xl font-semibold text-sapphire">{formatIdr(quote?.totalIdr ?? 0)}</span>
            </div>
            {!isAuthenticated() && <ButtonLink href="/login" variant="secondary" className="w-full">Sign in to continue</ButtonLink>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
