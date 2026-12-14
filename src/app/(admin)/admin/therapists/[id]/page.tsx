'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Banknote } from 'lucide-react';
import { api } from '@/lib/api';
import { useApiData } from '@/lib/use-api';
import { formatIdr } from '@/lib/utils';
import type { Earning } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/field';
import { StatCard } from '@/components/ui/stat-card';
import { Avatar, Skeleton } from '@/components/ui/primitives';

interface AdminTherapist {
  id: string; display_name: string; gender: string; skill_tags: string;
  years_experience: number; average_rating: number; completed_bookings: number;
  status: string; bank_name: string; bank_account_number: string; bank_account_holder: string;
}

export default function AdminTherapistDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: therapists, loading } = useApiData<AdminTherapist[]>('/admin/therapists');
  const { data: earnings } = useApiData<Earning[]>('/admin/finance/earnings');
  const t = therapists?.find((row) => row.id === params.id);
  const mine = (earnings ?? []).filter((e) => e.therapist_id === params.id);
  const [message, setMessage] = useState('');

  if (loading || !t) return <div className="mx-auto max-w-5xl px-4 py-12"><Skeleton className="h-96" /></div>;

  async function setStatus(status: 'ACTIVE' | 'SUSPENDED') {
    setMessage('');
    try { await api.patch(`/admin/therapists/${t!.id}/status`, { status }); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Update failed'); }
  }

  return (
    <div>
      <Link href="/admin/therapists" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-slate"><ArrowLeft size={16} aria-hidden="true" /> All therapists</Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-4">
          <Avatar name={t.display_name} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-display text-4xl text-sapphire">{t.display_name}</h1><Badge tone={t.status === 'ACTIVE' ? 'success' : 'warning'} dot>{t.status}</Badge></div>
            <p className="mt-1 text-sm text-muted">{t.years_experience} years · {JSON.parse(t.skill_tags).join(' · ')}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setStatus(t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')}>{t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</Button>
          <Button onClick={() => setMessage('Profile saved.')}>Save changes</Button>
        </div>
      </div>
      {message && <p role="status" className="mb-4 rounded-input border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Bookings" value={String(mine.length)} />
        <StatCard label="Gross" value={<span className="tabular">{formatIdr(mine.reduce((s, e) => s + e.gross_idr, 0))}</span>} />
        <StatCard label="Commission" value={<span className="tabular">{formatIdr(mine.reduce((s, e) => s + e.commission_idr, 0))}</span>} />
        <StatCard label="Rating" value={`★ ${Number(t.average_rating).toFixed(1)}`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Profile & contract</h2></CardHeader>
          <CardBody className="space-y-4">
            <Field label="Display name" htmlFor="t-name"><Input id="t-name" defaultValue={t.display_name} /></Field>
            <Field label="Specialties" htmlFor="t-specialty"><Input id="t-specialty" defaultValue={JSON.parse(t.skill_tags).join(', ')} /></Field>
            <Field label="Commission rule" htmlFor="t-rule"><Select id="t-rule" defaultValue="global"><option value="global">Global · Rp 15.000 + 15%</option><option value="custom">Custom override</option></Select></Field>
            <Field label="Bank account" htmlFor="t-bank" hint="Visible to administrators only."><Input id="t-bank" className="tabular" defaultValue={`${t.bank_name} · ${t.bank_account_number}`} /></Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Earning history</h2></CardHeader>
          <CardBody className="space-y-3">
            {mine.length === 0 && <p className="text-sm text-muted">No earnings recorded for this therapist.</p>}
            {mine.slice(0, 6).map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b border-hairline pb-3 last:border-0">
                <div><p className="text-sm font-semibold text-slate">{e.booking_id}</p><p className="tabular text-xs text-muted">{new Date(e.created_at).toLocaleDateString('id-ID')} · {e.status}</p></div>
                <span className="tabular text-sm font-semibold">{formatIdr(e.net_payable_idr)}</span>
              </div>
            ))}
            <p className="flex items-center gap-2 pt-2 text-xs text-muted"><Banknote size={14} aria-hidden="true" /> Payouts are settled in weekly batches.</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
