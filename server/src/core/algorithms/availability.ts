/** Sweep-line availability computation. Pure; no database access. */

const MS_MINUTE = 60_000;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
const MAX_WINDOW_DAYS = 31;

interface Interval { readonly start: number; readonly end: number }
interface Candidate extends Interval { readonly slotMinutes: number }

export interface ScheduleRule {
  readonly dayOfWeek: number;
  readonly startTime: string;
  readonly endTime: string;
  readonly slotMinutes: number;
  readonly bufferMinutes: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
}
export interface TimeOff { readonly startsAt: string; readonly endsAt: string }
export interface BookedInterval { readonly scheduledStart: string; readonly scheduledEnd: string }
export interface AvailabilityQuery {
  readonly from: string; readonly to: string; readonly now: string;
  readonly leadTimeMinutes: number; readonly serviceDurationMinutes: number;
  readonly rules: readonly ScheduleRule[];
  readonly timeOff: readonly TimeOff[];
  readonly bookings: readonly BookedInterval[];
}
export interface Slot { readonly start: string; readonly end: string }

function parseHhMm(value: string): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!m) throw new RangeError(`Invalid HH:mm: ${value}`);
  return Number(m[1]) * 60 + Number(m[2]);
}
function dayStart(epochMs: number): number {
  const d = new Date(epochMs + JAKARTA_OFFSET_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - JAKARTA_OFFSET_MS;
}
function dateKey(epochMs: number): string {
  const d = new Date(epochMs + JAKARTA_OFFSET_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
function merge(input: readonly Interval[]): Interval[] {
  if (!input.length) return [];
  const sorted = [...input].sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Interval[] = [];
  let current = { ...sorted[0] };
  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i];
    if (next.start <= current.end) current = { start: current.start, end: Math.max(current.end, next.end) };
    else { out.push(current); current = { ...next }; }
  }
  out.push(current);
  return out;
}
function lowerBoundByEnd(intervals: readonly Interval[], t: number): number {
  let lo = 0, hi = intervals.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (intervals[mid].end <= t) lo = mid + 1; else hi = mid;
  }
  return lo;
}
function slice(candidate: Candidate, blocked: readonly Interval[], durationMs: number, stepMs: number, earliest: number, emit: (s: number, e: number) => void): void {
  let cursor = candidate.start;
  let i = lowerBoundByEnd(blocked, cursor);
  const free = (s: number, e: number) => {
    for (let start = s; start + durationMs <= e; start += stepMs) if (start >= earliest) emit(start, start + durationMs);
  };
  while (i < blocked.length && cursor < candidate.end) {
    const b = blocked[i];
    if (b.start >= candidate.end) break;
    if (b.start > cursor) free(cursor, Math.min(b.start, candidate.end));
    cursor = Math.max(cursor, b.end);
    i++;
  }
  if (cursor < candidate.end) free(cursor, candidate.end);
}

export function computeAvailability(q: AvailabilityQuery): Slot[] {
  if (q.serviceDurationMinutes <= 0 || q.leadTimeMinutes < 0) throw new RangeError('invalid duration or lead time');
  const windowStart = Date.parse(q.from), windowEnd = Date.parse(q.to);
  if (!Number.isFinite(windowStart) || !Number.isFinite(windowEnd) || windowEnd <= windowStart) throw new RangeError('invalid window');
  const firstDay = dayStart(windowStart), lastDay = dayStart(windowEnd - 1);
  const days = Math.round((lastDay - firstDay) / DAY_MS) + 1;
  if (days > MAX_WINDOW_DAYS) throw new RangeError('window exceeds 31 days');
  const earliest = Date.parse(q.now) + q.leadTimeMinutes * MS_MINUTE;

  const candidates: Candidate[] = [];
  let maxBuffer = 0;
  for (let d = 0; d < days; d++) {
    const startOfDay = firstDay + d * DAY_MS;
    const key = dateKey(startOfDay);
    const dow = new Date(startOfDay + JAKARTA_OFFSET_MS).getUTCDay();
    for (const rule of q.rules) {
      if (rule.dayOfWeek !== dow || key < rule.effectiveFrom || (rule.effectiveTo !== null && key > rule.effectiveTo)) continue;
      const s = parseHhMm(rule.startTime), e = parseHhMm(rule.endTime);
      if (e <= s || rule.slotMinutes <= 0) continue;
      const start = Math.max(startOfDay + s * MS_MINUTE, windowStart);
      const end = Math.min(startOfDay + e * MS_MINUTE, windowEnd);
      if (end - start < q.serviceDurationMinutes * MS_MINUTE) continue;
      candidates.push({ start, end, slotMinutes: rule.slotMinutes });
      maxBuffer = Math.max(maxBuffer, rule.bufferMinutes);
    }
  }

  const blocked: Interval[] = [];
  for (const t of q.timeOff) {
    const start = Math.max(Date.parse(t.startsAt), windowStart);
    const end = Math.min(Date.parse(t.endsAt), windowEnd);
    if (end > start) blocked.push({ start, end });
  }
  for (const b of q.bookings) {
    const start = Math.max(Date.parse(b.scheduledStart) - maxBuffer * MS_MINUTE, windowStart);
    const end = Math.min(Date.parse(b.scheduledEnd) + maxBuffer * MS_MINUTE, windowEnd);
    if (end > start) blocked.push({ start, end });
  }

  const merged = merge(blocked);
  const seen = new Set<string>();
  const slots: Slot[] = [];
  for (const c of candidates) {
    slice(c, merged, q.serviceDurationMinutes * MS_MINUTE, c.slotMinutes * MS_MINUTE, earliest, (s, e) => {
      const key = `${s}|${e}`;
      if (!seen.has(key)) { seen.add(key); slots.push({ start: new Date(s).toISOString(), end: new Date(e).toISOString() }); }
    });
  }
  return slots.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}
