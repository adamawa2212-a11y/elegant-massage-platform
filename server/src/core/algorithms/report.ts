export type LedgerAccount =
  | 'CUSTOMER_RECEIVABLE' | 'BANK_CASH' | 'PLATFORM_COMMISSION'
  | 'THERAPIST_PAYABLE' | 'REFUND_PAYABLE' | 'EXPENSE' | 'ADJUSTMENT';

export interface LedgerEntry {
  readonly occurredAt: string;
  readonly debitAccount: LedgerAccount;
  readonly creditAccount: LedgerAccount;
  readonly amountIdr: number;
}
export interface DailyReport {
  readonly day: string;
  readonly grossCollectedIdr: number;
  readonly commissionIdr: number;
  readonly therapistAccruedIdr: number;
  readonly payoutsIdr: number;
  readonly refundsIdr: number;
  readonly expensesIdr: number;
  readonly netCashIdr: number;
}

interface Acc { gross: number; commission: number; accrued: number; payouts: number; refunds: number; expenses: number }
const empty = (): Acc => ({ gross: 0, commission: 0, accrued: 0, payouts: 0, refunds: 0, expenses: 0 });
const OFFSET = 7 * 60 * 60 * 1000;

function dayKey(iso: string): string {
  const d = new Date(Date.parse(iso) + OFFSET);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** O(N) time, O(D) space. All figures derive from the append-only ledger. */
export function aggregateDaily(entries: readonly LedgerEntry[], from: string, to: string): DailyReport[] {
  const start = Date.parse(from), end = Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new RangeError('bad period');
  const buckets = new Map<string, Acc>();
  for (const e of entries) {
    const t = Date.parse(e.occurredAt);
    if (t < start || t >= end) continue;
    const a = buckets.get(dayKey(e.occurredAt)) ?? empty();
    switch (`${e.debitAccount}->${e.creditAccount}`) {
      case 'BANK_CASH->CUSTOMER_RECEIVABLE': a.gross += e.amountIdr; break;
      case 'CUSTOMER_RECEIVABLE->PLATFORM_COMMISSION': a.commission += e.amountIdr; break;
      case 'CUSTOMER_RECEIVABLE->THERAPIST_PAYABLE': a.accrued += e.amountIdr; break;
      case 'THERAPIST_PAYABLE->BANK_CASH': a.payouts += e.amountIdr; break;
      case 'REFUND_PAYABLE->BANK_CASH': a.refunds += e.amountIdr; break;
      case 'EXPENSE->BANK_CASH': a.expenses += e.amountIdr; break;
      default: break;
    }
    buckets.set(dayKey(e.occurredAt), a);
  }
  return [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([day, a]) => ({
    day,
    grossCollectedIdr: a.gross,
    commissionIdr: a.commission,
    therapistAccruedIdr: a.accrued,
    payoutsIdr: a.payouts,
    refundsIdr: a.refunds,
    expensesIdr: a.expenses,
    netCashIdr: a.gross - a.refunds - a.payouts - a.expenses,
  }));
}
