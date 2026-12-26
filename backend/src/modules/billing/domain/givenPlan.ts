/** The dates staff may choose when they give somebody a plan. */

const DAY = 24 * 60 * 60 * 1000;
export const LONGEST_GIFT_YEARS = 10;

export type DatesProblem = 'STARTS_IN_FUTURE' | 'ALREADY_ENDED' | 'ENDS_BEFORE_START' | 'TOO_LONG';

export const DATES_MESSAGE: Record<DatesProblem, string> = {
  STARTS_IN_FUTURE: 'The start date cannot be in the future.',
  ALREADY_ENDED: 'The expiration date must be in the future.',
  ENDS_BEFORE_START: 'The expiration date must be after the start date.',
  TOO_LONG: `A plan can run for at most ${LONGEST_GIFT_YEARS} years.`,
};

export const datesProblem = (startsAt: Date, expiresAt: Date, now: Date): DatesProblem | null => {
  // "Today" may already have begun where the admin sits
  if (startsAt.getTime() > now.getTime() + DAY) return 'STARTS_IN_FUTURE';
  if (expiresAt <= now) return 'ALREADY_ENDED';
  if (expiresAt <= startsAt) return 'ENDS_BEFORE_START';
  const latest = new Date(now);
  latest.setFullYear(latest.getFullYear() + LONGEST_GIFT_YEARS);
  return expiresAt.getTime() > latest.getTime() + DAY ? 'TOO_LONG' : null;
};

/** How the token of a plan starts that staff gave: it was neither bought nor a coupon. */
export const GIVEN_BY_STAFF = 'admin_';

export const isGivenByStaff = (subscription: { price: number; purchaseToken?: string }): boolean =>
  subscription.price === 0 && !!subscription.purchaseToken?.startsWith(GIVEN_BY_STAFF);
