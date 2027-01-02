import { ENTERPRISE_TIER_LIMITS, FREE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../../config/subscriptionConstants';
import { agencyAgentListingLimit, isAgencyAgentProduct } from '../../../utils/planListingLimit';

export type PlanTier = 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer';

export interface PlanAccess {
  tier: PlanTier;
  listingsLimit: number;
  /** -1 is unlimited. */
  savedSearchesLimit: number;
  promotionCoupons: number;
}

/** The numbers of a plan as staff set them; every one may be missing on an old product. */
export interface PlanNumbers {
  tier?: string;
  listingsLimit?: number;
  savedSearchesLimit?: number;
  promotionCoupons?: number;
}

export const FREE_ACCESS: PlanAccess = {
  tier: 'free',
  listingsLimit: FREE_TIER_LIMITS.LISTINGS,
  savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
  promotionCoupons: FREE_TIER_LIMITS.PROMOTION_COUPONS,
};

/** What the plan is called decides first; its product's own tier covers plans staff made under any other name. */
export const planKindOf = (productId: string, product?: PlanNumbers | null): 'pro' | 'agency' | 'buyer' | null => {
  if (productId.includes('buyer')) return 'buyer';
  if (productId.includes('pro')) return 'pro';
  if (productId.includes('enterprise') || productId.includes('agency')) return 'agency';
  return product?.tier === 'pro' || product?.tier === 'agency' || product?.tier === 'buyer' ? product.tier : null;
};

/**
 * Whether buying one plan ends the other. An agency's plan and the one from its
 * code run next to a Pro of one's own, so neither is ended by it.
 */
export const replacesPlan = (bought: string, other: string): boolean => {
  if (isAgencyAgentProduct(bought) || isAgencyAgentProduct(other)) return false;
  const [now, before] = [planKindOf(bought), planKindOf(other)];
  return now === before || before === 'buyer';
};

/**
 * What a plan gives its holder. One rule for everybody who asks: giving a plan
 * by hand and reading the account back must never disagree about it.
 */
export const planAccess = (
  productId: string,
  product: PlanNumbers | null | undefined,
  agency: { isMember: boolean; isOwner: boolean },
  free: PlanAccess = FREE_ACCESS,
): PlanAccess => {
  if (isAgencyAgentProduct(productId) && !agency.isOwner) {
    // Included in the agency's own plan: someone who left the agency no longer has it
    if (!agency.isMember) return free;
    return {
      tier: 'agency_agent',
      listingsLimit: agencyAgentListingLimit(product),
      savedSearchesLimit: product?.savedSearchesLimit ?? ENTERPRISE_TIER_LIMITS.SAVED_SEARCHES,
      promotionCoupons: 0, // They share the agency's
    };
  }
  switch (planKindOf(productId, product)) {
    case 'pro': {
      const limits = productId.includes('monthly') ? PRO_TIER_LIMITS.MONTHLY : PRO_TIER_LIMITS.YEARLY;
      return {
        tier: 'pro',
        listingsLimit: product?.listingsLimit ?? limits.LISTINGS,
        savedSearchesLimit: product?.savedSearchesLimit ?? limits.SAVED_SEARCHES,
        promotionCoupons: product?.promotionCoupons ?? limits.PROMOTION_COUPONS,
      };
    }
    case 'agency':
      return {
        tier: 'agency_owner',
        listingsLimit: product?.listingsLimit ?? ENTERPRISE_TIER_LIMITS.LISTINGS,
        savedSearchesLimit: product?.savedSearchesLimit ?? ENTERPRISE_TIER_LIMITS.SAVED_SEARCHES,
        promotionCoupons: product?.promotionCoupons ?? ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS,
      };
    case 'buyer':
      return {
        tier: 'buyer',
        // A paid plan never leaves an account with less than it had for free
        listingsLimit: Math.max(product?.listingsLimit ?? 0, free.listingsLimit),
        savedSearchesLimit: product?.savedSearchesLimit ?? free.savedSearchesLimit,
        promotionCoupons: product?.promotionCoupons ?? 0,
      };
    default:
      return free;
  }
};
