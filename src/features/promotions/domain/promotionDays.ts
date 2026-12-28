/** How long a promotion lasts. The same rules as on the server, which checks them again. */

export const PROMOTION_DAYS = [7, 15, 30] as const;
export type PromotionDays = (typeof PROMOTION_DAYS)[number];
export const LONGEST_PROMOTION_DAYS = 30;

/** "Featured agency" is sold by the week. */
export const AGENCY_FEATURE_DAYS = [7, 14, 28] as const;
export type AgencyFeatureDays = (typeof AGENCY_FEATURE_DAYS)[number];

const DAY = 86_400_000;

/** How many whole days can still be added to a promotion that ends on this day: never more than 30 days from today. */
export const daysToExtend = (endDate: Date | string | undefined, now = new Date()): number => {
  const end = endDate ? new Date(endDate).getTime() : NaN;
  const left = Number.isFinite(end) ? Math.max(0, end - now.getTime()) : 0;
  return Math.max(0, Math.floor((LONGEST_PROMOTION_DAYS * DAY - left) / DAY));
};

/** The choices that still fit in that many days. */
export const choicesWithin = (possible: number): PromotionDays[] => PROMOTION_DAYS.filter((days) => days <= possible);

/** Keeps the choice when it fits, else the longest one that does. */
export const fittingChoice = (wanted: PromotionDays, possible: number): PromotionDays => {
  const choices = choicesWithin(possible);
  return choices.includes(wanted) ? wanted : choices[choices.length - 1] ?? wanted;
};
