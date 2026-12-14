'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { brand } from '@/config/brand';
import { api } from '@/lib/api';
import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { Badge } from '@/components/ui/badge';

export default function LoginPage() {
  const router = useRouter();
  const { verifyOtp } = useAuth();
  const [stage, setStage] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [requestId, setRequestId] = useState('');
  const [devCode, setDevCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function requestCode() {
    setBusy(true); setError('');
    try {
      const result = await api.post<{ requestId: string; devCode?: string }>('/auth/otp/request', { phone });
      setRequestId(result.requestId);
      setDevCode(result.devCode ?? '');
      setStage('code');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send code');
    } finally { setBusy(false); }
  }

  async function confirm() {
    setBusy(true); setError('');
    try {
      await verifyOtp(phone, code, requestId);
      router.push('/bookings');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not verify code');
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20">
      <h1 className="font-display text-4xl text-sapphire">Welcome back</h1>
      <p className="mt-2 text-center text-sm text-muted">Sign in to manage your bookings with {brand.name}.</p>

      <Card className="mt-8 w-full">
        <CardBody className="space-y-5">
          {error && <p role="alert" className="rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          {stage === 'phone' ? (
            <>
              <Field label="Phone number" htmlFor="phone" hint="We will send a one-time code via SMS.">
                <Input id="phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08xxxxxxxxxx" />
              </Field>
              <Button className="w-full" onClick={requestCode} disabled={busy || phone.length < 8}>
                {busy ? 'Sending…' : 'Send code'} <ArrowRight size={15} aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">Enter the 6-digit code sent to <strong className="tabular text-slate">{phone}</strong>.</p>
              {devCode && <p className="rounded-input bg-rose-wash px-4 py-2 text-xs text-slate">Development code: <strong className="tabular">{devCode}</strong></p>}
              <Field label="One-time code" htmlFor="otp">
                <Input id="otp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" className="tabular tracking-[0.4em]" />
              </Field>
              <Button className="w-full" disabled={busy || code.length !== 6} onClick={confirm}>{busy ? 'Verifying…' : 'Verify & continue'}</Button>
              <button type="button" onClick={() => setStage('phone')} className="w-full text-xs text-muted hover:text-slate">Use a different number</button>
            </>
          )}
          <div className="flex items-center justify-center border-t border-hairline pt-4"><Badge tone="rose">Secure OTP sign-in</Badge></div>
        </CardBody>
      </Card>
    </div>
  );
}
