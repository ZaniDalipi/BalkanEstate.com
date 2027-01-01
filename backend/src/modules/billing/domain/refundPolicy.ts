/** When somebody gets their money back: the rules of the public refund policy page. */

const DAY = 86_400_000;
/** The whole price back within these days after the plan started. */
export const REFUND_DAYS = { monthly: 7, yearly: 30 } as const;

export type NoRefund = 'nothing_paid' | 'too_late' | 'not_first_purchase' | 'refunded_before';

export interface PaidPurchase {
  paidMinor: number;
  boughtAt: Date;
  billingPeriod?: string;
  /** Whether they paid for a plan before this one. */
  paidBefore: boolean;
  /** Whether they ever got money back: everybody can once. */
  refundedBefore: boolean;
}

export type RefundVerdict = { possible: true; until: Date } | { possible: false; reason: NoRefund; until?: Date };

export const refundUntil = (boughtAt: Date, billingPeriod?: string): Date =>
  new Date(boughtAt.getTime() + (billingPeriod === 'yearly' ? REFUND_DAYS.yearly : REFUND_DAYS.monthly) * DAY);

export const refundVerdict = (purchase: PaidPurchase, now: Date): RefundVerdict => {
  if (purchase.paidMinor <= 0) return { possible: false, reason: 'nothing_paid' };
  const until = refundUntil(purchase.boughtAt, purchase.billingPeriod);
  if (purchase.refundedBefore) return { possible: false, reason: 'refunded_before', until };
  if (purchase.paidBefore) return { possible: false, reason: 'not_first_purchase', until };
  return now <= until ? { possible: true, until } : { possible: false, reason: 'too_late', until };
};
