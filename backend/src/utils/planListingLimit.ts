import {
  AGENCY_AGENT_LIMITS,
  FREE_TIER_LIMITS,
  PRO_TIER_LIMITS,
  TRIAL_LIMITS,
} from '../config/subscriptionConstants';

/** The plan every agency member gets, included in the agency's Enterprise plan. */
export const AGENCY_AGENT_PRODUCT_ID = 'agency_agent_yearly';

/**
 * `user.activeListingsLimit` holds a limit an admin (or a game reward) gave one
 * user by hand. The free default means "nothing given by hand": the user then
 * follows their plan.
 */
export const NO_LISTING_OVERRIDE = FREE_TIER_LIMITS.LISTINGS;

/**
 * What an account carries over from before it joined an agency: 0 for a new
 * agent, the free default, the trial, or a monthly Pro plan. None of them is a
 * decision about the membership, so none may cap it.
 */
const LIMITS_FROM_BEFORE_JOINING: readonly number[] = [
  0,
  NO_LISTING_OVERRIDE,
  TRIAL_LIMITS.LISTINGS,
  PRO_TIER_LIMITS.MONTHLY.LISTINGS,
];

export const isAgencyAgentProduct = (productId?: string | null): boolean =>
  !!productId?.includes('agency_agent');

/** Listings per month for an agency member: the product's number, set by the admin. */
export const agencyAgentListingLimit = (product?: { listingsLimit?: number } | null): number =>
  product?.listingsLimit || AGENCY_AGENT_LIMITS.LISTINGS_PER_MONTH;

/**
 * Active listings an account without a paid plan may have: its stored limit,
 * which an admin can raise or lower by hand, or the free default when none is
 * stored (new agents start with 0). A paid tier whose plan is gone gets the
 * default, so a limit left from that plan never outlives it.
 */
export const freeListingLimit = (
  subscription?: { tier?: string; listingsLimit?: number | null } | null,
): number => {
  const tier = subscription?.tier || 'free';
  if (tier !== 'free' && tier !== 'buyer') return FREE_TIER_LIMITS.LISTINGS;
  return subscription?.listingsLimit || FREE_TIER_LIMITS.LISTINGS;
};

/** The limit a paid user really has: their plan's, unless one was set by hand. */
export const effectiveListingLimit = (input: {
  tier: string;
  planLimit: number;
  storedOverride?: number | null;
}): number => {
  const { tier, planLimit, storedOverride } = input;
  if (typeof storedOverride !== 'number') return planLimit;
  if (tier === 'agency_agent' && LIMITS_FROM_BEFORE_JOINING.includes(storedOverride)) return planLimit;
  return storedOverride;
};
