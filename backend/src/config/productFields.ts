/** The fields of a plan that staff set; ids and dates belong to the database. */
export const PRODUCT_FIELDS = [
  'productId', 'name', 'description', 'type', 'tier', 'price', 'currency', 'billingPeriod', 'durationDays',
  'googlePlayProductId', 'appStoreProductId', 'externalProductId', 'externalPriceId', 'trialPeriodDays', 'hasFreeTrial',
  'gracePeriodDays', 'features', 'targetRole', 'displayOrder', 'badge', 'badgeColor', 'highlighted', 'cardStyle', 'isActive',
  'isVisible', 'maxActiveSubscriptions', 'listingsLimit', 'agencyListings', 'privateListings', 'promotionCoupons', 'premiumCoupons', 'highlightedCoupons',
  'featuredCoupons', 'agentCoupons', 'teamMembersLimit', 'includedBuildings', 'residencesPerYear', 'aiMessagesLimit',
  'aiInsightsLimit', 'imageDescriptionLimit', 'roomStyleLimit', 'savedSearchesLimit', 'earlyAccessListings', 'advancedMarketInsights',
] as const;
