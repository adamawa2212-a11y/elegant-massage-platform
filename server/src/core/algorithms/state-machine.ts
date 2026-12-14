export type BookingStatus =
  | 'PENDING_PAYMENT' | 'CONFIRMED' | 'ASSIGNED' | 'IN_PROGRESS'
  | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'REFUNDED' | 'DISPUTED';

export type BookingEvent =
  | 'PAYMENT_PAID' | 'PAYMENT_EXPIRED' | 'ASSIGN' | 'START'
  | 'COMPLETE' | 'NO_SHOW' | 'CANCEL' | 'DISPUTE' | 'RESOLVE' | 'REFUND';

const TRANSITIONS: Readonly<Record<BookingStatus, Partial<Record<BookingEvent, BookingStatus>>>> = {
  PENDING_PAYMENT: { PAYMENT_PAID: 'CONFIRMED', CANCEL: 'CANCELLED', PAYMENT_EXPIRED: 'CANCELLED' },
  CONFIRMED: { ASSIGN: 'ASSIGNED', CANCEL: 'CANCELLED', NO_SHOW: 'NO_SHOW', PAYMENT_EXPIRED: 'CANCELLED' },
  ASSIGNED: { START: 'IN_PROGRESS', CANCEL: 'CANCELLED', NO_SHOW: 'NO_SHOW' },
  IN_PROGRESS: { COMPLETE: 'COMPLETED', NO_SHOW: 'NO_SHOW', DISPUTE: 'DISPUTED' },
  COMPLETED: { DISPUTE: 'DISPUTED' },
  DISPUTED: { RESOLVE: 'COMPLETED', REFUND: 'REFUNDED' },
  CANCELLED: {}, NO_SHOW: {}, REFUNDED: {},
};

export class IllegalTransitionError extends Error {
  constructor(readonly from: BookingStatus, readonly event: BookingEvent) {
    super(`Illegal transition ${from} --${event}-->`);
  }
}
export class StaleVersionError extends Error {
  constructor(readonly expected: number, readonly actual: number) {
    super(`Version conflict: expected ${expected}, actual ${actual}`);
  }
}

export interface BookingState { readonly status: BookingStatus; readonly version: number }

export const TERMINAL: ReadonlySet<BookingStatus> = new Set(['CANCELLED', 'NO_SHOW', 'REFUNDED']);

export function transition(state: BookingState, event: BookingEvent, expectedVersion: number = state.version): BookingState {
  if (state.version !== expectedVersion) throw new StaleVersionError(expectedVersion, state.version);
  const next = TRANSITIONS[state.status][event];
  if (next === undefined) throw new IllegalTransitionError(state.status, event);
  return { status: next, version: state.version + 1 };
}
