/** How long a promotion lasts. Never more than 30 days ahead, also when it is extended. */

export const PROMOTION_DAYS = [7, 15, 30] as const;
export type PromotionDays = (typeof PROMOTION_DAYS)[number];
export const LONGEST_PROMOTION_DAYS = 30;

const DAY = 86_400_000;

export const isPromotionDays = (value: unknown): value is PromotionDays => (PROMOTION_DAYS as readonly unknown[]).includes(value);

/** How many whole days can still be added to a promotion that ends on this day. */
export const daysToExtend = (endDate: Date, now = new Date()): number => {
  const left = Math.max(0, endDate.getTime() - now.getTime());
  return Math.max(0, Math.floor((LONGEST_PROMOTION_DAYS * DAY - left) / DAY));
};

/** The new last day, cut at 30 days from today; never earlier than it was. */
export const extendedEnd = (endDate: Date, days: number, now = new Date()): Date => {
  const from = Math.max(endDate.getTime(), now.getTime());
  return new Date(Math.max(from, Math.min(from + days * DAY, now.getTime() + LONGEST_PROMOTION_DAYS * DAY)));
};
