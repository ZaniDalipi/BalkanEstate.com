/** Which products are plans a person can subscribe to, and how long a payment lasts. */

export interface PlanProduct {
  productId: string;
  type?: string;
  tier?: string;
  billingPeriod?: string;
  isActive: boolean;
}

const PLAN_TIERS: readonly string[] = ['pro', 'agency', 'buyer'];
const PLAN_PERIODS: readonly string[] = ['monthly', 'yearly'];

/**
 * Promotions, agency featuring and residence passes are products too, but are
 * bought in their own flows. Sold here they would turn into a subscription.
 */
export const isSellablePlan = (product: PlanProduct): boolean =>
  product.isActive
  && (product.type ?? 'subscription') === 'subscription'
  && PLAN_PERIODS.includes(product.billingPeriod ?? 'monthly')
  && (product.tier === undefined || PLAN_TIERS.includes(product.tier))
  && !product.productId.startsWith('featured_agency_');

/** The shop has some plans twice, under an old and a new name. */
const NEW_NAME: Readonly<Record<string, string>> = {
  seller_pro_monthly: 'pro_monthly', seller_pro_yearly: 'pro_yearly', seller_enterprise_yearly: 'agency_yearly', buyer_pro_monthly: 'buyer_monthly',
};
export const samePlan = (one: string, other: string): boolean => (NEW_NAME[one] ?? one) === (NEW_NAME[other] ?? other);

/** Adds the paid period; 31 January plus a month is the last day of February, not 3 March. */
export const periodEnd = (start: Date, billingPeriod?: string): Date => {
  const end = new Date(start);
  const day = end.getDate();
  if (billingPeriod === 'yearly') end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  if (end.getDate() !== day) end.setDate(0);
  return end;
};

/** Where the last paid period began: what is left when that period is refunded. */
export const periodBefore = (end: Date, billingPeriod?: string): Date => {
  const start = new Date(end);
  const day = start.getDate();
  if (billingPeriod === 'yearly') start.setFullYear(start.getFullYear() - 1);
  else start.setMonth(start.getMonth() - 1);
  if (start.getDate() !== day) start.setDate(0);
  return start;
};

/** A renewal starts when the paid time ends, so paying early loses nothing. */
export const renewalStart = (now: Date, paidUntil?: Date | null): Date =>
  paidUntil && paidUntil > now ? new Date(paidUntil) : now;

/** An unused paid period can be taken back into use only when the person themselves ended it. */
export const canUndoCancellation = (
  subscription: { status: string; expirationDate: Date; cancellationReason?: string },
  now: Date,
): boolean =>
  subscription.expirationDate > now
  && (subscription.status === 'pending_cancellation'
    || (subscription.status === 'canceled' && subscription.cancellationReason === CANCELED_BY_USER));

export const CANCELED_BY_USER = 'user_request';
