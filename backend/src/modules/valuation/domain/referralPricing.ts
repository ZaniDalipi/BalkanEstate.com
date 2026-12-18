/**
 * Referral pricing: which commercial terms apply to an introduction, and the
 * fee they produce. Terms are snapshotted when the professional accepts; later
 * price changes never touch an accepted referral.
 */

import { addMinor, applyBasisPoints } from './money';

export const PRICING_MODELS = ['FREE', 'PAY_PER_QUALIFIED_LEAD', 'PAY_PER_ACCEPTED_LEAD', 'PAY_PER_CONFIRMED_APPOINTMENT', 'SUCCESS_FEE', 'HYBRID'] as const;
export type PricingModel = (typeof PRICING_MODELS)[number];

export interface PricingRule {
  id: string;
  model: PricingModel;
  /** Scope: the most specific matching rule wins. Unset means "any". */
  countryCode?: string;
  agencyId?: string;
  agentId?: string;
  plan?: string;
  propertyCategory?: string;
  campaign?: string;
  agreementVersion: string;
  /** Fixed per-lead/appointment fee, minor units. */
  fixedFeeMinor?: number;
  /** Success fee as a share of the agent's eligible commission, basis points. */
  successRateBp?: number;
  /** Optional cap on any single success fee, minor units. */
  successFeeCapMinor?: number;
  taxRateBp?: number;
  currency: string;
  attributionDays: number;
  enabled: boolean;
  validFrom: string;
  validTo?: string;
}

export interface PricingSnapshot {
  ruleId: string;
  model: PricingModel;
  agreementVersion: string;
  fixedFeeMinor: number;
  successRateBp: number;
  successFeeCapMinor: number | null;
  taxRateBp: number;
  currency: string;
  attributionDays: number;
  acceptedAt: string;
}

const SPECIFICITY: (keyof PricingRule)[] = ['agentId', 'agencyId', 'campaign', 'plan', 'propertyCategory', 'countryCode'];

export function resolvePricing(
  rules: readonly PricingRule[],
  ctx: { countryCode: string; agencyId?: string; agentId?: string; plan?: string; propertyCategory?: string; campaign?: string },
  at: Date,
): PricingRule | null {
  const applicable = rules.filter((r) => {
    if (!r.enabled) return false;
    if (new Date(r.validFrom) > at || (r.validTo && new Date(r.validTo) <= at)) return false;
    return SPECIFICITY.every((k) => r[k] === undefined || r[k] === (ctx as Record<string, unknown>)[k]);
  });
  const rank = (r: PricingRule) => SPECIFICITY.reduce((s, k, i) => s + (r[k] !== undefined ? 2 ** (SPECIFICITY.length - i) : 0), 0);
  return applicable.sort((a, b) => rank(b) - rank(a) || (a.id < b.id ? -1 : 1))[0] ?? null;
}

export function snapshotOf(rule: PricingRule, acceptedAt: Date): PricingSnapshot {
  return {
    ruleId: rule.id, model: rule.model, agreementVersion: rule.agreementVersion,
    fixedFeeMinor: rule.fixedFeeMinor ?? 0, successRateBp: rule.successRateBp ?? 0,
    successFeeCapMinor: rule.successFeeCapMinor ?? null, taxRateBp: rule.taxRateBp ?? 0,
    currency: rule.currency, attributionDays: rule.attributionDays, acceptedAt: acceptedAt.toISOString(),
  };
}

/** How the agent's commission was agreed with the seller. */
export type CommissionBasis =
  | { kind: 'rate'; salePriceMinor: number; rateBp: number }
  | { kind: 'fixed'; amountMinor: number }
  /** The agent's share of a split commission (e.g. with a co-broker). */
  | { kind: 'split'; totalCommissionMinor: number; agentShareBp: number };

export function eligibleCommissionMinor(basis: CommissionBasis): number {
  switch (basis.kind) {
    case 'rate': return applyBasisPoints(basis.salePriceMinor, basis.rateBp);
    case 'fixed': return basis.amountMinor;
    default: return applyBasisPoints(basis.totalCommissionMinor, basis.agentShareBp);
  }
}

export interface SuccessFee {
  commissionMinor: number;
  feeMinor: number;
  taxMinor: number;
  totalMinor: number;
  currency: string;
}

/**
 * Success fee = referral rate × the agent's verified, eligible commission.
 * Example: €150,000 × 3% = €4,500 commission; × 20% = €900 fee.
 */
export function successFee(snapshot: PricingSnapshot, basis: CommissionBasis, refundedMinor = 0): SuccessFee {
  if (snapshot.model !== 'SUCCESS_FEE' && snapshot.model !== 'HYBRID') {
    return { commissionMinor: eligibleCommissionMinor(basis), feeMinor: 0, taxMinor: 0, totalMinor: 0, currency: snapshot.currency };
  }
  const commissionMinor = Math.max(0, eligibleCommissionMinor(basis) - refundedMinor);
  let feeMinor = applyBasisPoints(commissionMinor, snapshot.successRateBp);
  if (snapshot.successFeeCapMinor !== null) feeMinor = Math.min(feeMinor, snapshot.successFeeCapMinor);
  const taxMinor = applyBasisPoints(feeMinor, snapshot.taxRateBp);
  return { commissionMinor, feeMinor, taxMinor, totalMinor: addMinor(feeMinor, taxMinor), currency: snapshot.currency };
}

/** Fixed fee due when a referral reaches a billable milestone, if any. */
export function milestoneFeeMinor(snapshot: PricingSnapshot, reached: 'qualified' | 'accepted' | 'appointment'): number {
  const due: Record<PricingModel, ('qualified' | 'accepted' | 'appointment')[]> = {
    FREE: [], SUCCESS_FEE: [],
    PAY_PER_QUALIFIED_LEAD: ['qualified'], PAY_PER_ACCEPTED_LEAD: ['accepted'],
    PAY_PER_CONFIRMED_APPOINTMENT: ['appointment'], HYBRID: ['accepted'],
  };
  return due[snapshot.model].includes(reached) ? snapshot.fixedFeeMinor : 0;
}
