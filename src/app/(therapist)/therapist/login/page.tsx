'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';

export default function TherapistLoginPage() {
  const router = useRouter();
  const { loginStaff } = useAuth();
  const [email, setEmail] = useState('t1@elegant.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setError('');
    try {
      const user = await loginStaff(email, password);
      if (!user.roles.includes('THERAPIST')) throw new Error('This account is not a therapist account');
      router.push('/therapist/dashboard');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Login failed'); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Partner portal</p>
      <h1 className="mt-2 font-display text-4xl text-sapphire">Therapist sign in</h1>
      <Card className="mt-8">
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Welcome back</h2></CardHeader>
        <CardBody className="space-y-4">
          {error && <p role="alert" className="rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <Field label="Email" htmlFor="therapist-email"><Input id="therapist-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="therapist-password"><Input id="therapist-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button className="w-full" onClick={submit} disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        </CardBody>
      </Card>
    </div>
  );
}
