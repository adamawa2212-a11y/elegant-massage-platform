'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { brand } from '@/config/brand';
import { useAuth } from '@/components/providers/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';

export default function AdminLoginPage() {
  const router = useRouter();
  const { loginStaff } = useAuth();
  const [email, setEmail] = useState('admin@elegant.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true); setError('');
    try {
      await loginStaff(email, password);
      router.push('/admin/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed');
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-md py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Operations</p>
      <h1 className="mt-2 font-display text-4xl text-sapphire">Staff sign in</h1>
      <p className="mt-1 text-sm text-muted">Access the {brand.name} management console.</p>
      <Card className="mt-8">
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Welcome back</h2></CardHeader>
        <CardBody className="space-y-4">
          {error && <p role="alert" className="rounded-input border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <Field label="Email" htmlFor="admin-email"><Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="admin-password"><Input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <Button className="w-full" onClick={submit} disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'}</Button>
        </CardBody>
      </Card>
    </div>
  );
}
