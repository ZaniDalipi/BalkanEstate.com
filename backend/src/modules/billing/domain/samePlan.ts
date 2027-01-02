/**
 * Plans that are in the database under two names, because older accounts still
 * have the first one. They are one plan to everybody, so they must never
 * promise or allow different things.
 */
const SAME_PLAN: readonly (readonly [string, string])[] = [
  ['buyer_monthly', 'buyer_pro_monthly'],
  ['pro_monthly', 'seller_pro_monthly'],
  ['pro_yearly', 'seller_pro_yearly'],
  ['agency_yearly', 'seller_enterprise_yearly'],
];

/** What the two share. Price, name and visibility stay each one's own. */
const SHARED_FIELDS = [
  'features', 'listingsLimit', 'agencyListings', 'privateListings', 'promotionCoupons', 'premiumCoupons', 'highlightedCoupons', 'featuredCoupons',
  'agentCoupons', 'teamMembersLimit', 'residencesPerYear', 'aiMessagesLimit', 'aiInsightsLimit', 'imageDescriptionLimit', 'roomStyleLimit',
  'savedSearchesLimit', 'earlyAccessListings', 'advancedMarketInsights',
] as const;

export const otherNameOf = (productId: string): string | null => {
  const pair = SAME_PLAN.find((names) => names.includes(productId));
  return pair?.find((name) => name !== productId) ?? null;
};

/** The part of a change that the same plan under its other name gets too. */
export const sharedPart = (change: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(SHARED_FIELDS.filter((field) => change[field] !== undefined).map((field) => [field, change[field]]));
