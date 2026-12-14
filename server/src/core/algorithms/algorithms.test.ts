import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { quote, type CommissionRule } from './commission';
import { transition, IllegalTransitionError, StaleVersionError } from './state-machine';
import { reconcile, verifySignature, type WebhookEvent } from './webhook';
import { computeAvailability, type AvailabilityQuery } from './availability';
import { planPayoutBatch, type Earning } from './payout';
import { aggregateDaily } from './report';

describe('commission', () => {
  const rule = (over: Partial<CommissionRule> = {}): CommissionRule => ({
    id: 'r1', therapistId: null, fixedFeeIdr: 15_000, percentBps: 1500,
    effectiveFrom: '2026-01-01T00:00:00Z', effectiveTo: null, ...over,
  });
  const input = (over: Record<string, unknown> = {}) => ({
    basePriceIdr: 150_000, addOnPricesIdr: [] as number[], therapistId: 't1',
    at: '2026-06-14T03:00:00Z', rules: [rule()], ...over,
  });

  it('computes fixed fee + percentage', () => {
    const r = quote(input());
    expect(r.commissionTotalIdr).toBe(37_500);
    expect(r.therapistNetIdr).toBe(112_500);
  });

  it('clamps commission to total when net would be negative', () => {
    const r = quote(input({ rules: [rule({ percentBps: 10000, fixedFeeIdr: 50_000 })] }));
    expect(r.commissionTotalIdr).toBe(150_000);
    expect(r.therapistNetIdr).toBe(0);
  });

  it('prefers therapist override, then newest rule, and honours exclusive effectiveTo', () => {
    const global = rule({ id: 'global' });
    const old = rule({ id: 'old', therapistId: 't1', effectiveFrom: '2026-02-01T00:00:00Z' });
    const fresh = rule({ id: 'fresh', therapistId: 't1', effectiveFrom: '2026-03-01T00:00:00Z' });
    expect(quote(input({ rules: [global, old, fresh] })).ruleId).toBe('fresh');
    expect(quote(input({ rules: [rule({ effectiveTo: '2026-06-14T03:00:00Z' })] })).ruleId).toBeNull();
  });

  it('rounds half-up and rejects invalid money', () => {
    expect(quote(input({ basePriceIdr: 100, addOnPricesIdr: [50], rules: [rule({ fixedFeeIdr: 0 })] })).percentAmountIdr).toBe(23);
    expect(() => quote(input({ basePriceIdr: -1 }))).toThrow(RangeError);
    expect(() => quote(input({ rules: [rule({ percentBps: 10001 })] }))).toThrow(RangeError);
  });
});

describe('state machine', () => {
  it('walks the happy path', () => {
    let s = transition({ status: 'PENDING_PAYMENT' as const, version: 1 }, 'PAYMENT_PAID');
    s = transition(s, 'ASSIGN');
    s = transition(s, 'START');
    s = transition(s, 'COMPLETE');
    expect(s).toEqual({ status: 'COMPLETED', version: 5 });
  });
  it('rejects illegal transitions and stale versions', () => {
    expect(() => transition({ status: 'REFUNDED', version: 1 }, 'CANCEL')).toThrow(IllegalTransitionError);
    expect(() => transition({ status: 'CONFIRMED', version: 4 }, 'ASSIGN', 3)).toThrow(StaleVersionError);
  });
});

describe('webhook reconciliation', () => {
  const key = 'server-secret';
  const ev = (over: Partial<WebhookEvent> = {}): WebhookEvent => ({
    orderId: 'ORD-1', statusCode: '200', transactionStatus: 'settlement',
    grossAmount: '150000', fraudStatus: 'accept', ...over,
  });
  const sign = (e: WebhookEvent) => createHmac('sha256', key).update(`${e.orderId}${e.statusCode}${e.grossAmount}${key}`).digest('hex');

  it('verifies signatures with constant-time comparison', () => {
    expect(verifySignature(ev(), key, sign(ev()))).toBe(true);
    expect(verifySignature(ev(), key, 'deadbeef')).toBe(false);
  });
  it('applies a valid settlement exactly once', () => {
    expect(reconcile('PENDING', ev(), key, sign(ev()))).toMatchObject({ action: 'APPLY', newStatus: 'PAID' });
    expect(reconcile('PAID', ev(), key, sign(ev())).reason).toBe('DUPLICATE');
  });
  it('ignores out-of-order and conflicting terminal events', () => {
    const late = ev({ transactionStatus: 'pending' });
    expect(reconcile('PAID', late, key, sign(late)).reason).toBe('STALE_NONTERMINAL_AFTER_TERMINAL');
    const refund = ev({ transactionStatus: 'refund' });
    expect(reconcile('PAID', refund, key, sign(refund)).reason).toBe('TERMINAL_CONFLICT_ALERT');
  });
  it('releases the slot on expiry', () => {
    const expired = ev({ transactionStatus: 'expire' });
    expect(reconcile('PENDING', expired, key, sign(expired)).effects).toEqual(['CANCEL_BOOKING', 'RELEASE_SLOT']);
  });
});

describe('availability', () => {
  const base: AvailabilityQuery = {
    from: '2026-06-14T00:00:00Z', to: '2026-06-15T00:00:00Z', now: '2026-06-13T00:00:00Z',
    leadTimeMinutes: 0, serviceDurationMinutes: 60,
    rules: [{ dayOfWeek: 0, startTime: '09:00', endTime: '12:00', slotMinutes: 60, bufferMinutes: 0, effectiveFrom: '2026-01-01', effectiveTo: null }],
    timeOff: [], bookings: [],
  };

  it('emits Jakarta-aligned slots', () => {
    expect(computeAvailability(base).map((s) => s.start)).toEqual([
      '2026-06-14T02:00:00.000Z', '2026-06-14T03:00:00.000Z', '2026-06-14T04:00:00.000Z',
    ]);
  });
  it('returns nothing for a fully blocked rule', () => {
    expect(computeAvailability({ ...base, timeOff: [{ startsAt: '2026-06-13T00:00:00Z', endsAt: '2026-06-14T23:00:00Z' }] })).toEqual([]);
  });
  it('applies buffer on both sides of a booking', () => {
    const booking = [{ scheduledStart: '2026-06-14T03:00:00Z', scheduledEnd: '2026-06-14T04:00:00Z' }];
    // Blocked = 02:30–04:30Z. The 09:00–12:00 WIB rule ends at 05:00Z,
    // leaving only 30-minute remainders, so no 60-minute slot fits.
    expect(computeAvailability({ ...base, rules: [{ ...base.rules[0], bufferMinutes: 30 }], bookings: booking })).toEqual([]);
    // Extending the rule to 13:00 WIB leaves 04:30–06:00Z free → one slot at 04:30Z.
    const extended = computeAvailability({
      ...base,
      rules: [{ ...base.rules[0], endTime: '13:00', bufferMinutes: 30 }],
      bookings: booking,
    });
    expect(extended.map((s) => s.start)).toEqual(['2026-06-14T04:30:00.000Z']);
  });
  it('enforces lead time and rejects oversized windows', () => {
    expect(computeAvailability({ ...base, now: '2026-06-14T02:30:00Z', leadTimeMinutes: 60 })).toHaveLength(1);
    expect(() => computeAvailability({ ...base, to: '2026-08-01T00:00:00Z' })).toThrow(RangeError);
  });
});

describe('payout planning', () => {
  const e = (id: string, therapistId: string, net: number, status: Earning['status'] = 'PAYABLE'): Earning =>
    ({ id, therapistId, bookingId: `b-${id}`, netPayableIdr: net, status });
  const input = { periodStart: '2026-06-07T17:00:00Z', periodEnd: '2026-06-14T17:00:00Z', batchNumber: 'PAY-W23', earnings: [], adjustments: [] };

  it('groups by therapist deterministically and ignores non-eligible earnings', () => {
    const p = planPayoutBatch({ ...input, earnings: [e('e2', 't1', 50_000), e('e1', 't2', 70_000), e('e3', 't1', 30_000, 'PAID')] });
    expect(p.items.map((i) => i.therapistId)).toEqual(['t1', 't2']);
    expect(p.totalIdr).toBe(120_000);
  });
  it('defers therapists whose balance is wiped out', () => {
    const p = planPayoutBatch({ ...input, earnings: [e('e1', 't1', 50_000)], adjustments: [{ id: 'a1', therapistId: 't1', amountIdr: -50_000, appliedBatchId: null }] });
    expect(p.items).toEqual([]);
    expect(p.deferredTherapistIds).toEqual(['t1']);
  });
});

describe('report aggregation', () => {
  const entry = (day: string, d: 'BANK_CASH' | 'CUSTOMER_RECEIVABLE' | 'THERAPIST_PAYABLE' | 'EXPENSE', c: 'CUSTOMER_RECEIVABLE' | 'PLATFORM_COMMISSION' | 'THERAPIST_PAYABLE' | 'BANK_CASH', amount: number) =>
    ({ occurredAt: `${day}T03:00:00Z`, debitAccount: d, creditAccount: c, amountIdr: amount });

  it('derives revenue, commission and net cash from canonical postings', () => {
    const rows = [
      entry('2026-06-14', 'BANK_CASH', 'CUSTOMER_RECEIVABLE', 150_000),
      entry('2026-06-14', 'CUSTOMER_RECEIVABLE', 'PLATFORM_COMMISSION', 37_500),
      entry('2026-06-14', 'CUSTOMER_RECEIVABLE', 'THERAPIST_PAYABLE', 112_500),
      entry('2026-06-14', 'EXPENSE', 'BANK_CASH', 5_000),
    ];
    const [r] = aggregateDaily(rows, '2026-06-13T17:00:00Z', '2026-06-14T17:00:00Z');
    expect(r.grossCollectedIdr).toBe(150_000);
    expect(r.commissionIdr).toBe(37_500);
    expect(r.netCashIdr).toBe(145_000);
  });
  it('excludes out-of-period entries and unknown pairs', () => {
    const rows = [entry('2026-06-13', 'BANK_CASH', 'CUSTOMER_RECEIVABLE', 10), { occurredAt: '2026-06-14T03:00:00Z', debitAccount: 'ADJUSTMENT' as const, creditAccount: 'BANK_CASH' as const, amountIdr: 99 }];
    const r = aggregateDaily(rows, '2026-06-13T17:00:00Z', '2026-06-14T17:00:00Z');
    expect(r).toHaveLength(1);
    expect(r[0].grossCollectedIdr).toBe(0);
  });
});
