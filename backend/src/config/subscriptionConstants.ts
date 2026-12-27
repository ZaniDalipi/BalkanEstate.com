/**
 * Centralized subscription tier constants
 * All subscription limits and configurations should be defined here
 * to maintain consistency across the codebase.
 */

// Subscription tiers
export const SUBSCRIPTION_TIERS = {
  FREE: 'free',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const;

export type SubscriptionTier = typeof SUBSCRIPTION_TIERS[keyof typeof SUBSCRIPTION_TIERS];

// Billing periods
export const BILLING_PERIODS = {
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
} as const;

export type BillingPeriod = typeof BILLING_PERIODS[keyof typeof BILLING_PERIODS];

// Free tier limits
export const FREE_TIER_LIMITS: {
  LISTINGS: number;
  SAVED_SEARCHES: number;
  AI_MESSAGES: number;
  AI_INSIGHTS: number;
  IMAGE_DESCRIPTIONS: number;
  ROOM_STYLES: number;
  PROMOTION_COUPONS: number;
  PREMIUM_COUPONS: number;
  HIGHLIGHTED_COUPONS: number;
  FEATURED_COUPONS: number;
  AGENT_COUPONS: number;
} = {
  LISTINGS: 3,
  SAVED_SEARCHES: 3,
  AI_MESSAGES: 3,
  AI_INSIGHTS: 3,
  IMAGE_DESCRIPTIONS: 90, // photos read by the AI listing creator per month: 3 listings with 30 photos
  ROOM_STYLES: 3,
  PROMOTION_COUPONS: 0,
  PREMIUM_COUPONS: 0,
  HIGHLIGHTED_COUPONS: 0,
  FEATURED_COUPONS: 0,
  AGENT_COUPONS: 0,
};

// Pro tier limits
export const PRO_TIER_LIMITS: {
  MONTHLY: {
    LISTINGS: number;
    /** What the member adds to the total of their agency for the paid period. */
    AGENCY_LISTINGS: number;
    /** Listings a month as a private seller while in an agency. */
    PRIVATE_LISTINGS: number;
    PROMOTION_COUPONS: number;
    PREMIUM_COUPONS: number;
    HIGHLIGHTED_COUPONS: number;
    AI_INSIGHTS: number;
    SAVED_SEARCHES: number;
    AI_MESSAGES: number;
    IMAGE_DESCRIPTIONS: number;
    ROOM_STYLES: number;
  };
  YEARLY: {
    LISTINGS: number;
    AGENCY_LISTINGS: number;
    PRIVATE_LISTINGS: number;
    PROMOTION_COUPONS: number;
    PREMIUM_COUPONS: number;
    HIGHLIGHTED_COUPONS: number;
    AI_INSIGHTS: number;
    SAVED_SEARCHES: number;
    AI_MESSAGES: number;
    IMAGE_DESCRIPTIONS: number;
    ROOM_STYLES: number;
  };
} = {
  MONTHLY: {
    LISTINGS: 30, // a month
    AGENCY_LISTINGS: 30,
    PRIVATE_LISTINGS: 30,
    PROMOTION_COUPONS: 3, // 2 highlighted + 1 premium
    PREMIUM_COUPONS: 1,
    HIGHLIGHTED_COUPONS: 2,
    AI_INSIGHTS: 30,
    SAVED_SEARCHES: 50,
    AI_MESSAGES: -1, // unlimited (rate limited)
    IMAGE_DESCRIPTIONS: -1, // unlimited
    ROOM_STYLES: 50, // AI room restyles per month (image generation — capped for cost)
  },
  YEARLY: {
    LISTINGS: 500, // a year, may all be posted in one month
    AGENCY_LISTINGS: 500,
    PRIVATE_LISTINGS: 35,
    PROMOTION_COUPONS: 3, // per month
    PREMIUM_COUPONS: 1,
    HIGHLIGHTED_COUPONS: 2,
    AI_INSIGHTS: 30, // per month
    SAVED_SEARCHES: 50,
    AI_MESSAGES: -1, // unlimited
    IMAGE_DESCRIPTIONS: -1, // unlimited
    ROOM_STYLES: 50, // AI room restyles per month (image generation — capped for cost)
  },
};

// Enterprise tier limits
export const ENTERPRISE_TIER_LIMITS: {
  LISTINGS: number;
  PRIVATE_LISTINGS: number;
  TEAM_MEMBERS: number;
  PROMOTION_COUPONS: number;
  PREMIUM_COUPONS: number;
  HIGHLIGHTED_COUPONS: number;
  FEATURED_COUPONS: number;
  AI_INSIGHTS: number;
  SAVED_SEARCHES: number;
  AI_MESSAGES: number;
  IMAGE_DESCRIPTIONS: number;
  ROOM_STYLES: number;
} = {
  LISTINGS: 5000, // a year, shared by the whole agency
  PRIVATE_LISTINGS: 30, // a month, the owner's own
  TEAM_MEMBERS: 5,
  PROMOTION_COUPONS: 5,
  PREMIUM_COUPONS: 1,
  HIGHLIGHTED_COUPONS: 2,
  FEATURED_COUPONS: 2,
  AI_INSIGHTS: 30, // per person and month
  SAVED_SEARCHES: 50, // per person
  AI_MESSAGES: -1, // unlimited
  IMAGE_DESCRIPTIONS: -1, // unlimited
  ROOM_STYLES: 50, // per person and month
};

// Trial limits (for agents on trial)
export const TRIAL_LIMITS: {
  LISTINGS: number;
  DURATION_DAYS: number;
} = {
  LISTINGS: 10,
  DURATION_DAYS: 7,
};

// Agency tier limits
export const AGENCY_TIER_LIMITS = {
  YEARLY: {
    LISTINGS: 5000,
    AGENT_COUPONS: 5, // Monthly agent coupons
    PROMOTION_COUPONS: 5,
    PREMIUM_COUPONS: 1,
    HIGHLIGHTED_COUPONS: 2,
    FEATURED_COUPONS: 2,
    TEAM_MEMBERS: 5,
  },
  YEARLY_LARGE: {
    LISTINGS: 5000,
    AGENT_COUPONS: 10,
    PROMOTION_COUPONS: 10,
    PREMIUM_COUPONS: 5,
    HIGHLIGHTED_COUPONS: 5,
    FEATURED_COUPONS: 5,
    TEAM_MEMBERS: 10,
  },
};

// Agency agent limits (per agent, monthly)
export const AGENCY_AGENT_LIMITS = {
  LISTINGS_PER_MONTH: 30, // as a private seller; for the agency they use its total
  BILLING_PERIOD: 'monthly' as const,
  DURATION_DAYS: 30,
};

// Pro buyer limits
export const PRO_BUYER_LIMITS = {
  LISTINGS: 0, // Buyers don't create listings
  SAVED_SEARCHES: -1, // unlimited
  AI_MESSAGES: -1, // unlimited
  AI_INSIGHTS: 50, // per month
  IMAGE_DESCRIPTIONS: 50, // photos per month
  ROOM_STYLES: 30, // AI room restyles per month (image generation — capped for cost)
};

// Pricing (in EUR)
export const PRICING = {
  FREE: 0,
  PRO_MONTHLY: 25,
  PRO_YEARLY: 200,
  ENTERPRISE: 1000,
  AGENCY_YEARLY: 1000,
  AGENCY_YEARLY_LARGE: 2000,
  PRO_BUYER_MONTHLY: 10,
  PRO_BUYER_YEARLY: 100,
};

// Duration in days
export const DURATION_DAYS = {
  MONTHLY: 30,
  YEARLY: 365,
  GRACE_PERIOD: 3,
};

// Helper function to get listing limit by tier and billing period
export function getListingsLimit(tier: SubscriptionTier, billingPeriod?: BillingPeriod): number {
  switch (tier) {
    case SUBSCRIPTION_TIERS.FREE:
      return FREE_TIER_LIMITS.LISTINGS;
    case SUBSCRIPTION_TIERS.PRO:
      return billingPeriod === BILLING_PERIODS.YEARLY
        ? PRO_TIER_LIMITS.YEARLY.LISTINGS
        : PRO_TIER_LIMITS.MONTHLY.LISTINGS;
    case SUBSCRIPTION_TIERS.ENTERPRISE:
      return ENTERPRISE_TIER_LIMITS.LISTINGS;
    default:
      return FREE_TIER_LIMITS.LISTINGS;
  }
}

// Helper function to get default limit for a tier
export function getDefaultTierLimits(tier: SubscriptionTier) {
  switch (tier) {
    case SUBSCRIPTION_TIERS.FREE:
      return {
        listingsLimit: FREE_TIER_LIMITS.LISTINGS,
        savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
        aiMessagesLimit: FREE_TIER_LIMITS.AI_MESSAGES,
        aiInsightsLimit: FREE_TIER_LIMITS.AI_INSIGHTS,
        promotionCoupons: FREE_TIER_LIMITS.PROMOTION_COUPONS,
      };
    case SUBSCRIPTION_TIERS.PRO:
      return {
        listingsLimit: PRO_TIER_LIMITS.YEARLY.LISTINGS,
        savedSearchesLimit: PRO_TIER_LIMITS.YEARLY.SAVED_SEARCHES,
        aiMessagesLimit: PRO_TIER_LIMITS.YEARLY.AI_MESSAGES,
        aiInsightsLimit: PRO_TIER_LIMITS.YEARLY.AI_INSIGHTS,
        promotionCoupons: PRO_TIER_LIMITS.YEARLY.PROMOTION_COUPONS,
      };
    case SUBSCRIPTION_TIERS.ENTERPRISE:
      return {
        listingsLimit: ENTERPRISE_TIER_LIMITS.LISTINGS,
        savedSearchesLimit: ENTERPRISE_TIER_LIMITS.SAVED_SEARCHES,
        aiMessagesLimit: ENTERPRISE_TIER_LIMITS.AI_MESSAGES,
        aiInsightsLimit: ENTERPRISE_TIER_LIMITS.AI_INSIGHTS,
        promotionCoupons: ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS,
      };
    default:
      return {
        listingsLimit: FREE_TIER_LIMITS.LISTINGS,
        savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
        aiMessagesLimit: FREE_TIER_LIMITS.AI_MESSAGES,
        aiInsightsLimit: FREE_TIER_LIMITS.AI_INSIGHTS,
        promotionCoupons: FREE_TIER_LIMITS.PROMOTION_COUPONS,
      };
  }
}
