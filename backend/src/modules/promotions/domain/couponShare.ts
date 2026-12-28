/** The promotion coupons a plan gives each month. An agency's are shared by its whole team. */

export const COUPON_TIERS = ['highlight', 'premium', 'featured'] as const;
export type CouponTier = (typeof COUPON_TIERS)[number];
export type CouponCounts = Record<CouponTier, number>;

export interface PlanCoupons { highlightedCoupons?: number; premiumCoupons?: number; featuredCoupons?: number }

/** A calendar month, as the coupons are given out on the 1st. */
export const monthOf = (now: Date): { from: Date; until: Date } => ({
  from: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
  until: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - 1),
});

export const couponsOf = (plan: PlanCoupons | null | undefined, otherwise: CouponCounts): CouponCounts => ({
  highlight: plan?.highlightedCoupons ?? otherwise.highlight,
  premium: plan?.premiumCoupons ?? otherwise.premium,
  featured: plan?.featuredCoupons ?? otherwise.featured,
});

/** What is still to be given out: used ones count, those that ran out unused are replaced. */
export const missingCoupons = (share: CouponCounts, given: CouponCounts): CouponCounts => ({
  highlight: Math.max(0, share.highlight - given.highlight),
  premium: Math.max(0, share.premium - given.premium),
  featured: Math.max(0, share.featured - given.featured),
});
