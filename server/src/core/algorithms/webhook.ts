import { createHmac, timingSafeEqual } from 'node:crypto';

export type PaymentState = 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
export type Effect = 'CONFIRM_BOOKING' | 'CAPTURE_LEDGER' | 'CANCEL_BOOKING' | 'RELEASE_SLOT' | 'POST_REFUND';

export interface WebhookEvent {
  readonly orderId: string;
  readonly statusCode: string;
  readonly transactionStatus: string;
  readonly grossAmount: string;
  readonly fraudStatus: 'accept' | 'challenge' | '';
}

export interface Decision {
  readonly action: 'REJECT' | 'NOOP' | 'APPLY';
  readonly newStatus?: PaymentState;
  readonly effects: readonly Effect[];
  readonly reason: string;
}

const TERMINAL: ReadonlySet<PaymentState> = new Set(['PAID', 'EXPIRED', 'REFUNDED']);

export function verifySignature(e: WebhookEvent, serverKey: string, received: string): boolean {
  const payload = `${e.orderId}${e.statusCode}${e.grossAmount}${serverKey}`;
  const expected = createHmac('sha256', serverKey).update(payload).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function normalize(e: WebhookEvent): PaymentState | null {
  const accepted = e.fraudStatus === 'accept' || e.fraudStatus === '';
  switch (e.transactionStatus) {
    case 'capture': return accepted ? 'PAID' : 'PENDING';
    case 'settlement': return 'PAID';
    case 'pending': return 'PENDING';
    case 'deny':
    case 'cancel': return 'FAILED';
    case 'expire': return 'EXPIRED';
    case 'refund': return 'REFUNDED';
    case 'partial_refund': return 'PARTIALLY_REFUNDED';
    default: return null;
  }
}

export function reconcile(current: PaymentState, e: WebhookEvent, serverKey: string, receivedSignature: string): Decision {
  if (!verifySignature(e, serverKey, receivedSignature)) return { action: 'REJECT', effects: [], reason: 'INVALID_SIGNATURE' };
  const incoming = normalize(e);
  if (incoming === null) return { action: 'NOOP', effects: [], reason: 'UNKNOWN_STATUS' };
  if (current === incoming) return { action: 'NOOP', effects: [], reason: 'DUPLICATE' };
  if (TERMINAL.has(current) && !TERMINAL.has(incoming)) return { action: 'NOOP', effects: [], reason: 'STALE_NONTERMINAL_AFTER_TERMINAL' };
  if (TERMINAL.has(current) && TERMINAL.has(incoming)) return { action: 'NOOP', effects: [], reason: 'TERMINAL_CONFLICT_ALERT' };

  switch (incoming) {
    case 'PAID': return { action: 'APPLY', newStatus: 'PAID', effects: ['CONFIRM_BOOKING', 'CAPTURE_LEDGER'], reason: 'PAID' };
    case 'EXPIRED': return { action: 'APPLY', newStatus: 'EXPIRED', effects: ['CANCEL_BOOKING', 'RELEASE_SLOT'], reason: 'EXPIRED' };
    case 'FAILED': return { action: 'APPLY', newStatus: 'FAILED', effects: ['CANCEL_BOOKING', 'RELEASE_SLOT'], reason: 'FAILED' };
    case 'REFUNDED': return { action: 'APPLY', newStatus: 'REFUNDED', effects: ['POST_REFUND'], reason: 'REFUNDED' };
    case 'PARTIALLY_REFUNDED': return { action: 'APPLY', newStatus: 'PARTIALLY_REFUNDED', effects: ['POST_REFUND'], reason: 'PARTIALLY_REFUNDED' };
    default: return { action: 'NOOP', effects: [], reason: 'PENDING_NO_EFFECT' };
  }
}
