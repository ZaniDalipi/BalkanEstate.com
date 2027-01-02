/** Whether a promotion coupon fits what it is used for. Dates and counters are checked by the claim itself. */

export interface CouponFacts {
  applicableTiers?: readonly string[];
  applicableDurations?: readonly number[];
  minimumPurchaseAmount?: number;
}
export interface CouponUse { tier?: string; duration?: number; price: number }

const listed = (values: readonly (string | number)[]): string => values.join(', ');

/** The reason it doesn't fit, or null. */
export const couponMisfit = (coupon: CouponFacts, { tier, duration, price }: CouponUse): string | null => {
  const { applicableTiers: tiers, applicableDurations: durations, minimumPurchaseAmount: minimum } = coupon;
  if (tier && tiers?.length && !tiers.includes(tier)) return `This coupon is only valid for ${listed(tiers)} promotion tiers.`;
  if (duration && durations?.length && !durations.includes(duration)) return `This coupon is only valid for ${listed(durations)} days.`;
  if (minimum && price < minimum) return `This coupon requires a minimum purchase of €${minimum.toFixed(2)}.`;
  return null;
};
