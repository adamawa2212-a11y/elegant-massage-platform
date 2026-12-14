'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { therapists } from '@/data/mock';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Avatar } from '@/components/ui/primitives';

const me = therapists[0];

export default function TherapistProfilePage() {
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">My account</p><h1 className="mt-2 font-display text-4xl text-sapphire">Profile</h1><p className="mt-1 text-sm text-muted">Keep your public profile and payout details current.</p></div>
        <Button onClick={() => setSaved(true)}><Save size={15} aria-hidden="true" /> Save changes</Button>
      </div>

      {saved && <p role="status" className="mb-4 rounded-input border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Profile saved.</p>}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="h-fit p-6 text-center">
          <Avatar name={me.name} size="xl" className="mx-auto" />
          <h2 className="mt-4 font-display text-2xl text-sapphire">{me.name}</h2>
          <p className="mt-1 text-xs text-muted">{me.specialty.join(' · ')}</p>
          <CardBody className="mt-4 px-0 pb-0 pt-4">
            <input type="file" accept="image/*" aria-label="Upload profile photo" className="w-full text-xs text-muted file:mr-3 file:rounded-button file:bg-rose-wash file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate" />
            <p className="mt-2 text-[11px] text-muted">JPG or PNG, max 5 MB. Up to 5 photos.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Public details</h2></CardHeader>
          <CardBody className="space-y-4">
            <Field label="Display name" htmlFor="p-name"><Input id="p-name" defaultValue={me.name} /></Field>
            <Field label="Years of experience" htmlFor="p-years"><Input id="p-years" className="tabular" defaultValue={me.experienceYears} /></Field>
            <Field label="Specialties" htmlFor="p-specialty"><Input id="p-specialty" defaultValue={me.specialty.join(', ')} /></Field>
            <Field label="Bio" htmlFor="p-bio"><Textarea id="p-bio" defaultValue={me.bio} /></Field>
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Payout account</h2><p className="text-xs text-muted">Visible only to you and administrators.</p></CardHeader>
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <Field label="Bank" htmlFor="p-bank"><Input id="p-bank" defaultValue="BCA" /></Field>
          <Field label="Account number" htmlFor="p-account"><Input id="p-account" className="tabular" defaultValue="**** **** 8821" /></Field>
          <Field label="Account holder" htmlFor="p-holder"><Input id="p-holder" defaultValue={me.name.toUpperCase()} /></Field>
        </CardBody>
      </Card>
    </div>
  );
}
