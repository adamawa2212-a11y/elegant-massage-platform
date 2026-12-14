'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Field, Input } from '@/components/ui/field';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const defaults: Record<string, { start: string; end: string; on: boolean }> = Object.fromEntries(
  days.map((d, i) => [d, { start: '09:00', end: '18:00', on: i < 5 }]),
);

export default function TherapistSchedulePage() {
  const [week, setWeek] = useState(defaults);
  const [message, setMessage] = useState('');

  function toggle(day: string) {
    setWeek((prev) => ({ ...prev, [day]: { ...prev[day], on: !prev[day].on } }));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">My calendar</p><h1 className="mt-2 font-display text-4xl text-sapphire">Availability</h1><p className="mt-1 text-sm text-muted">Set recurring hours and block time away. Times are in WIB.</p></div>
        <Button onClick={() => setMessage('Schedule saved.')}>Save schedule</Button>
      </div>

      {message && <p role="status" className="mb-4 rounded-input border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>}

      <Card>
        <CardHeader><h2 className="font-display text-2xl text-sapphire">Weekly hours</h2></CardHeader>
        <CardBody className="space-y-3">
          {days.map((day) => (
            <div key={day} className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-hairline pb-3 last:border-0 sm:grid-cols-[140px_100px_100px_auto]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={week[day].on}
                  aria-label={`${day} available`}
                  onClick={() => toggle(day)}
                  className={`relative h-6 w-11 shrink-0 rounded-pill transition-colors ${week[day].on ? 'bg-rose' : 'bg-hairline'}`}
                >
                  <span className={`absolute top-1 h-4 w-4 rounded-pill bg-surface shadow transition-all ${week[day].on ? 'left-6' : 'left-1'}`} />
                </button>
                <span className="text-sm font-medium text-slate">{day}</span>
              </div>
              <Input aria-label={`${day} start`} type="time" className="tabular h-10 text-xs" value={week[day].start} onChange={(e) => setWeek((p) => ({ ...p, [day]: { ...p[day], start: e.target.value } }))} disabled={!week[day].on} />
              <Input aria-label={`${day} end`} type="time" className="tabular h-10 text-xs" value={week[day].end} onChange={(e) => setWeek((p) => ({ ...p, [day]: { ...p[day], end: e.target.value } }))} disabled={!week[day].on} />
              <Badge tone={week[day].on ? 'success' : 'neutral'}>{week[day].on ? 'Open' : 'Closed'}</Badge>
            </div>
          ))}
          <p className="pt-2 text-xs text-muted">A 30-minute buffer is applied between sessions for travel and reset.</p>
        </CardBody>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between"><h2 className="font-display text-2xl text-sapphire">Time off</h2><Button variant="secondary" size="sm"><Plus size={14} aria-hidden="true" /> Add time off</Button></CardHeader>
        <CardBody className="space-y-3">
          <Field label="Reason" htmlFor="timeoff-reason"><Input id="timeoff-reason" placeholder="e.g. Personal leave" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="From" htmlFor="timeoff-from"><Input id="timeoff-from" type="date" /></Field>
            <Field label="Until" htmlFor="timeoff-until"><Input id="timeoff-until" type="date" /></Field>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
