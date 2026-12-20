/** A subscription product as GET /products returns it. */
export interface Product {
  id: string;
  productId: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  billingPeriod?: 'monthly' | 'yearly' | 'one_time' | string;
  trialPeriodDays?: number;
  features: string[];
  targetRole: 'buyer' | 'seller' | 'agent' | 'all' | string;
  displayOrder: number;
  badge?: string;
  badgeColor?: string;
  highlighted?: boolean;
  cardStyle?: 'default' | 'premium' | 'dark';
  durationDays?: number;
  listingsLimit?: number;
  promotionCoupons?: number;
  // Promotion coupon breakdown
  premiumCoupons?: number;
  highlightedCoupons?: number;
  featuredCoupons?: number;
  // Agency-specific
  agentCoupons?: number;
  teamMembersLimit?: number;
  includedBuildings?: number;
  residencesPerYear?: number;
  // AI & Insights
  savedSearchesLimit?: number;
  aiMessagesLimit?: number;
  aiInsightsLimit?: number;
  imageDescriptionLimit?: number;
  // Other
  maxActiveSubscriptions?: number;
}

/** A listing or agency promotion plan (or special offer) as GET /promotion-plans returns it. */
export interface PromotionPlan {
  id: string;
  name: string;
  tier: string;
  category: 'listing' | 'agency';
  description?: string;
  icon?: string;
  features: string[];
  pricing: {
    duration7?: number;
    duration14?: number;
    duration28?: number;
    duration30?: number;
    duration90?: number;
  };
  visibilityMultiplier?: string;
  displayOrder?: number;
  badge?: string;
  highlighted?: boolean;
  cardStyle?: {
    gradientFrom?: string;
    gradientTo?: string;
    borderColor?: string;
    iconBgColor?: string;
    priceColor?: string;
  };
  isSpecialOffer?: boolean;
  availableFrom?: string;
  availableTo?: string;
  originalPriceMultiplier?: number;
  offerLabel?: string;
  isActive: boolean;
}

/** One of the signed-in user's listings, as the promotion pickers show it. */
export interface UserListing {
  id: string;
  address: string;
  price: number;
  imageUrl: string;
}

export type PricingTab = 'seller' | 'buyer' | 'listing' | 'agency';
export type PromoTier = 'featured' | 'highlight' | 'premium';
export type PromoDuration = 7 | 30 | 90;
export type AgencyDuration = 7 | 14 | 28 | 90;

/** What the checkout window is opened with. */
export interface SelectedPlan {
  name: string;
  price: number;
  interval: 'month' | 'year' | 'once';
  productId: string;
}

/** The user fields the pricing rules read (the session user has more). */
export interface PricingUser {
  role?: string;
  availableRoles?: string[];
  agentId?: string;
  licenseNumber?: string;
  agencyId?: string;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string | Date;
  subscription?: { tier?: string; status?: string; plan?: string; expiresAt?: string | Date };
}
