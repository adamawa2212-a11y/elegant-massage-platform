export interface Earning {
  readonly id: string;
  readonly therapistId: string;
  readonly bookingId: string;
  readonly netPayableIdr: number;
  readonly status: 'ACCRUED' | 'PAYABLE' | 'IN_BATCH' | 'PAID' | 'VOID';
}
export interface Adjustment {
  readonly id: string;
  readonly therapistId: string;
  readonly amountIdr: number;
  readonly appliedBatchId: string | null;
}
export interface GenerateInput {
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly batchNumber: string;
  readonly earnings: readonly Earning[];
  readonly adjustments: readonly Adjustment[];
}
export interface BatchItem { readonly earningId: string; readonly therapistId: string; readonly amountIdr: number }
export interface GeneratePlan {
  readonly batchNumber: string;
  readonly items: readonly BatchItem[];
  readonly totalIdr: number;
  readonly appliedAdjustmentIds: readonly string[];
  readonly deferredTherapistIds: readonly string[];
}

export function planPayoutBatch(input: GenerateInput): GeneratePlan {
  const start = Date.parse(input.periodStart), end = Date.parse(input.periodEnd);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new RangeError('bad period');

  const byTherapist = new Map<string, Earning[]>();
  for (const e of input.earnings) {
    if (e.status !== 'ACCRUED' && e.status !== 'PAYABLE') continue;
    const list = byTherapist.get(e.therapistId) ?? [];
    list.push(e);
    byTherapist.set(e.therapistId, list);
  }
  const adjustments = new Map<string, Adjustment[]>();
  for (const a of input.adjustments) {
    if (a.appliedBatchId !== null) continue;
    const list = adjustments.get(a.therapistId) ?? [];
    list.push(a);
    adjustments.set(a.therapistId, list);
  }

  const items: BatchItem[] = [];
  const applied: string[] = [];
  const deferred: string[] = [];
  for (const therapistId of [...byTherapist.keys()].sort()) {
    const earnings = byTherapist.get(therapistId)!;
    let net = earnings.reduce((sum, e) => sum + e.netPayableIdr, 0);
    const ads = adjustments.get(therapistId) ?? [];
    const delta = ads.reduce((sum, a) => sum + a.amountIdr, 0);
    if (net + delta <= 0) { deferred.push(therapistId); continue; }
    net += delta;
    applied.push(...ads.map((a) => a.id));
    for (const e of [...earnings].sort((a, b) => a.id.localeCompare(b.id))) {
      items.push({ earningId: e.id, therapistId, amountIdr: e.netPayableIdr });
    }
  }
  return {
    batchNumber: input.batchNumber,
    items,
    totalIdr: items.reduce((sum, i) => sum + i.amountIdr, 0),
    appliedAdjustmentIds: applied,
    deferredTherapistIds: deferred,
  };
}
