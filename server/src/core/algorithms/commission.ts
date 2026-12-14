/** Deterministic integer commission calculation. Residual always stays with the platform. */

export interface CommissionRule {
  readonly id: string;
  readonly therapistId: string | null;
  readonly fixedFeeIdr: number;
  readonly percentBps: number;
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
}

export interface QuoteInput {
  readonly basePriceIdr: number;
  readonly addOnPricesIdr: readonly number[];
  readonly therapistId: string;
  readonly at: string;
  readonly rules: readonly CommissionRule[];
}

export interface Quote {
  readonly baseIdr: number;
  readonly addOnsIdr: number;
  readonly totalIdr: number;
  readonly ruleId: string | null;
  readonly fixedFeeIdr: number;
  readonly percentBps: number;
  readonly percentAmountIdr: number;
  readonly commissionTotalIdr: number;
  readonly therapistNetIdr: number;
}

export function selectRule(rules: readonly CommissionRule[], therapistId: string, at: string): CommissionRule | null {
  const t = Date.parse(at);
  const active = rules.filter((r) => {
    const from = Date.parse(r.effectiveFrom);
    const to = r.effectiveTo === null ? Infinity : Date.parse(r.effectiveTo);
    return from <= t && t < to;
  });
  active.sort((a, b) => {
    const specificity = (b.therapistId === therapistId ? 1 : 0) - (a.therapistId === therapistId ? 1 : 0);
    if (specificity !== 0) return specificity;
    const byDate = Date.parse(b.effectiveFrom) - Date.parse(a.effectiveFrom);
    return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
  });
  return active[0] ?? null;
}

function roundBps(total: bigint, bps: number): bigint {
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) throw new RangeError('bps out of range');
  return (total * BigInt(bps) + 5000n) / 10000n;
}

export function quote(input: QuoteInput): Quote {
  if (!Number.isSafeInteger(input.basePriceIdr) || input.basePriceIdr < 0) throw new RangeError('bad base price');
  for (const p of input.addOnPricesIdr) if (!Number.isSafeInteger(p) || p < 0) throw new RangeError('bad add-on price');

  const base = BigInt(input.basePriceIdr);
  const addOns = input.addOnPricesIdr.reduce((sum, p) => sum + BigInt(p), 0n);
  const total = base + addOns;
  const rule = selectRule(input.rules, input.therapistId, input.at);
  const fixed = rule === null ? 0n : BigInt(rule.fixedFeeIdr);
  const bps = rule === null ? 0 : rule.percentBps;
  if (fixed < 0n) throw new RangeError('fixedFeeIdr must be >= 0');

  let percentAmount = roundBps(total, bps);
  let commission = fixed + percentAmount;
  if (commission > total) commission = total;
  const net = total - commission;

  return {
    baseIdr: input.basePriceIdr,
    addOnsIdr: Number(addOns),
    totalIdr: Number(total),
    ruleId: rule?.id ?? null,
    fixedFeeIdr: Number(fixed < commission ? fixed : commission),
    percentBps: bps,
    percentAmountIdr: Number(percentAmount < commission ? percentAmount : commission),
    commissionTotalIdr: Number(commission),
    therapistNetIdr: Number(net),
  };
}
