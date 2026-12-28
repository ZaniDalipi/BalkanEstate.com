import { LONGEST_PROMOTION_DAYS } from './promotionDays';

/** Rules for featuring an agency on the agencies page. */

export const TRIAL_DAYS = 7;
const LONGEST_TRIAL_DAYS = LONGEST_PROMOTION_DAYS;
const DAY = 86_400_000;

export const daysLater = (from: Date, days: number): Date => new Date(from.getTime() + days * DAY);

/** A coupon that takes nothing off and names days gives a longer trial instead. Null when it is not such a coupon. */
export const trialDaysOf = (coupon: { discountType: string; discountValue: number; description?: string }): number | null => {
  if (coupon.discountType !== 'fixed' || coupon.discountValue !== 0) return null;
  const days = Number(coupon.description?.match(/(\d{1,3})\s*day/i)?.[1]);
  return days >= 1 ? Math.min(days, LONGEST_TRIAL_DAYS) : null;
};
