/**
 * Promotion Tier Definitions
 * Inspired by industry leaders: Zillow, Realestate.com.au, Rightmove
 *
 * This configuration defines all available promotion tiers for property listings.
 * Each tier offers different levels of visibility and engagement features.
 */

export type PromotionTierType = 'standard' | 'featured' | 'highlight' | 'premium' | 'urgent';
export type PromotionDuration = 7 | 15 | 30 | 60 | 90;

export interface PromotionTierFeature {
  name: string;
  description: string;
  included: boolean;
}

export interface PromotionTier {
  id: PromotionTierType;
  name: string;
  tagline: string;
  description: string;
  detailedDescription: string;
  features: PromotionTierFeature[];
  displayMultiplier: number; // Size multiplier in search results (1 = standard)
  searchPriority: number; // Higher = appears first (0-100)
  badgeColor: string;
  badgeIcon: string;
  showImageCarousel: boolean;
  maxImages: number; // Number of images shown in listings
  autoRefreshDays?: number; // Auto-refresh to top every X days
  homepageFeatured: boolean;
  socialMediaPromotion: boolean;
  emailNewsletterInclusion: boolean;
  prioritySupport: boolean;
  highlightBorder: boolean;
  rotationDisplay: boolean; // For premium rotating display
}

export interface PromotionPricing {
  tierId: PromotionTierType;
  duration: PromotionDuration;
  price: number; // Price in EUR
  currency: string;
  discount?: number; // Percentage discount for longer durations
  popular?: boolean; // Mark as "most popular" option
}

export interface UrgentModifier {
  id: 'urgent';
  name: string;
  description: string;
  price: number; // Flat fee to add urgent badge
  badgeColor: string;
  canCombineWith: PromotionTierType[];
}

/**
 * Promotion Tier Definitions
 */
export const PROMOTION_TIERS: Record<PromotionTierType, PromotionTier> = {
  standard: {
    id: 'standard',
    name: 'Standard Listing',
    tagline: 'Basic visibility for your property',
    description: 'Free listing with basic features',
    detailedDescription: 'Your property will be listed with standard visibility in search results. Perfect for properties in high-demand areas or when you\'re not in a rush to sell.',
    features: [
      { name: 'Listed in search results', description: 'Appears in all relevant searches', included: true },
      { name: 'Property detail page', description: 'Full property information page', included: true },
      { name: 'Contact form', description: 'Buyers can reach out directly', included: true },
      { name: 'Map location', description: 'Show property on map', included: true },
      { name: 'Mobile app visibility', description: 'Visible on iOS and Android apps', included: true },
      { name: 'Priority placement', description: 'Enhanced visibility in results', included: false },
      { name: 'Homepage featuring', description: 'Featured on main homepage', included: false },
      { name: 'Image carousel', description: 'Multiple images in search results', included: false },
    ],
    displayMultiplier: 1.0,
    searchPriority: 10,
    badgeColor: '#6B7280',
    badgeIcon: '🏠',
    showImageCarousel: false,
    maxImages: 1,
    homepageFeatured: false,
    socialMediaPromotion: false,
    emailNewsletterInclusion: false,
    prioritySupport: false,
    highlightBorder: false,
    rotationDisplay: false,
  },

  featured: {
    id: 'featured',
    name: 'Featured Listing',
    tagline: 'Stand out with enhanced visibility',
    description: 'Featured placement above standard listings, with an image carousel',
    detailedDescription: 'Featured listings appear above standard listings and are twice as large, displaying 3 beautiful property images in an eye-catching carousel. Your property will stand out in search results and attract significantly more buyer attention. Perfect for competitive markets.',
    features: [
      { name: 'Everything in Standard', description: 'All basic features included', included: true },
      { name: '2x larger display', description: 'Double-sized listing card', included: true },
      { name: '3-image carousel', description: 'Showcase your best property photos', included: true },
      { name: '"Featured" badge', description: 'Eye-catching badge on listing', included: true },
      { name: 'Priority in search results', description: 'Appears above standard listings', included: true },
      { name: 'Mobile app priority', description: 'Enhanced mobile visibility', included: true },
      { name: 'Weekly performance report', description: 'Track views and engagement', included: true },
      { name: 'Homepage featuring', description: 'Featured on main homepage', included: false },
    ],
    displayMultiplier: 2.0,
    searchPriority: 40,
    badgeColor: '#7C3AED',
    badgeIcon: '⭐',
    showImageCarousel: true,
    maxImages: 3,
    homepageFeatured: false,
    socialMediaPromotion: false,
    emailNewsletterInclusion: false,
    prioritySupport: false,
    highlightBorder: false,
    rotationDisplay: false,
  },

  highlight: {
    id: 'highlight',
    name: 'Highlight Listing',
    tagline: 'Maximum visibility with distinctive highlighting',
    description: 'A coloured highlight, placement above Featured, and an automatic refresh every 3 days',
    detailedDescription: 'Highlight listings stand out in search results with a coloured border and background, show 3 property images, appear above Standard and Featured listings, and are refreshed to the top automatically every 3 days.',
    features: [
      { name: 'Everything in Featured', description: 'All featured benefits included', included: true },
      { name: 'Distinctive highlight border', description: 'Eye-catching colored border', included: true },
      { name: 'Colored background', description: 'Stand out with subtle background', included: true },
      { name: '3-image carousel', description: 'Premium photo showcase', included: true },
      { name: '"Highlight" badge', description: 'Premium highlight badge', included: true },
      { name: 'Priority over Featured', description: 'Appears above featured listings', included: true },
      { name: 'Auto-refresh every 3 days', description: 'Automatically bumped to top', included: true },
      { name: 'Homepage featured listings', description: 'Can appear in the featured listings on the homepage', included: true },
      { name: 'Performance analytics', description: 'Track views and engagement', included: true },
    ],
    displayMultiplier: 2.5,
    searchPriority: 70,
    badgeColor: '#0EA5E9',
    badgeIcon: '💎',
    showImageCarousel: true,
    maxImages: 3,
    autoRefreshDays: 3,
    homepageFeatured: true,
    socialMediaPromotion: false,
    emailNewsletterInclusion: false,
    prioritySupport: false,
    highlightBorder: true,
    rotationDisplay: false,
  },

  premium: {
    id: 'premium',
    name: 'Premium Premiere',
    tagline: 'Our highest exposure, at the top of search',
    description: 'Our highest promotion: placed above every other tier and first in line for the homepage',
    detailedDescription: 'Premium Premiere is our highest level of exposure. Your listing is placed above every other tier in search results, shown in the largest format, and first in line for the featured listings on the homepage.',
    features: [
      { name: 'Everything in Highlight', description: 'All highlight benefits included', included: true },
      { name: '3x largest display size', description: 'Giant, unmissable listing', included: true },
      { name: 'Top of search', description: 'Placed above every other tier', included: true },
      { name: '3-image premium carousel', description: 'High-quality image showcase', included: true },
      { name: '"Premium" badge', description: 'Exclusive premium badge', included: true },
      { name: 'Homepage featured listings', description: 'First in line for the featured listings on the homepage', included: true },
      { name: 'Real-time analytics dashboard', description: 'Comprehensive performance tracking', included: true },
    ],
    displayMultiplier: 3.0,
    searchPriority: 100,
    badgeColor: '#FFB800',
    badgeIcon: '👑',
    showImageCarousel: true,
    maxImages: 3,
    homepageFeatured: true,
    socialMediaPromotion: false,
    emailNewsletterInclusion: false,
    prioritySupport: false,
    highlightBorder: true,
    rotationDisplay: true,
  },

  urgent: {
    id: 'urgent',
    name: 'Urgent',
    tagline: 'Signal urgency to motivated buyers',
    description: 'Add an urgent badge to create immediate action',
    detailedDescription: 'The Urgent modifier adds a prominent red "URGENT" badge to your listing, telling buyers the sale is time-sensitive. It can be combined with any promotion tier.',
    features: [
      { name: 'Urgent badge', description: 'Prominent red urgent indicator', included: true },
            { name: 'Attracts motivated buyers', description: 'Serious buyers respond to urgency', included: true },
      { name: 'Combines with any tier', description: 'Add to Featured, Highlight, or Premium', included: true },
    ],
    displayMultiplier: 1.0,
    searchPriority: 5, // Adds +5 to base tier priority
    badgeColor: '#EF4444',
    badgeIcon: '🔥',
    showImageCarousel: false,
    maxImages: 1,
    homepageFeatured: false,
    socialMediaPromotion: false,
    emailNewsletterInclusion: false,
    prioritySupport: false,
    highlightBorder: false,
    rotationDisplay: false,
  },
};

/**
 * Promotion Pricing Table
 */
export const PROMOTION_PRICING: PromotionPricing[] = [
  // Standard (Free)
  { tierId: 'standard', duration: 30, price: 0, currency: 'EUR' },
  { tierId: 'standard', duration: 60, price: 0, currency: 'EUR' },
  { tierId: 'standard', duration: 90, price: 0, currency: 'EUR' },

  // Featured
  { tierId: 'featured', duration: 7, price: 1.99, currency: 'EUR' },
  { tierId: 'featured', duration: 15, price: 3.49, currency: 'EUR', discount: 12, popular: true },
  { tierId: 'featured', duration: 30, price: 5.99, currency: 'EUR', discount: 25 },
  { tierId: 'featured', duration: 60, price: 9.99, currency: 'EUR', discount: 38 },
  { tierId: 'featured', duration: 90, price: 13.99, currency: 'EUR', discount: 45 },

  // Highlight
  { tierId: 'highlight', duration: 7, price: 3.99, currency: 'EUR' },
  { tierId: 'highlight', duration: 15, price: 6.99, currency: 'EUR', discount: 12, popular: true },
  { tierId: 'highlight', duration: 30, price: 11.99, currency: 'EUR', discount: 25 },
  { tierId: 'highlight', duration: 60, price: 19.99, currency: 'EUR', discount: 38 },
  { tierId: 'highlight', duration: 90, price: 27.99, currency: 'EUR', discount: 45 },

  // Premium
  { tierId: 'premium', duration: 7, price: 7.99, currency: 'EUR' },
  { tierId: 'premium', duration: 15, price: 13.99, currency: 'EUR', discount: 12, popular: true },
  { tierId: 'premium', duration: 30, price: 23.99, currency: 'EUR', discount: 25 },
  { tierId: 'premium', duration: 60, price: 39.99, currency: 'EUR', discount: 38 },
  { tierId: 'premium', duration: 90, price: 55.99, currency: 'EUR', discount: 45 },
];

/**
 * Urgent Modifier Configuration
 */
export const URGENT_MODIFIER: UrgentModifier = {
  id: 'urgent',
  name: 'Urgent',
  description: 'Add a prominent "URGENT" badge to signal time sensitivity and attract motivated buyers',
  price: 0.99,
  badgeColor: '#EF4444',
  canCombineWith: ['standard', 'featured', 'highlight', 'premium'],
};

/**
 * Agency Plan Allocation
 * Number of free promoted listings per month based on agency subscription tier
 */
export interface AgencyPlanAllocation {
  planId: string;
  planName: string;
  monthlyFeaturedAds: number;
  monthlyHighlightAds: number;
  monthlyPremiumAds: number;
  discountPercentage: number;
}

export const AGENCY_PLAN_ALLOCATIONS: AgencyPlanAllocation[] = [
  {
    planId: 'free',
    planName: 'Free',
    monthlyFeaturedAds: 0,
    monthlyHighlightAds: 0,
    monthlyPremiumAds: 0,
    discountPercentage: 0,
  },
  {
    planId: 'pro_monthly',
    planName: 'Pro Monthly',
    monthlyFeaturedAds: 2,
    monthlyHighlightAds: 0,
    monthlyPremiumAds: 0,
    discountPercentage: 10,
  },
  {
    planId: 'pro_yearly',
    planName: 'Pro Yearly',
    monthlyFeaturedAds: 3,
    monthlyHighlightAds: 1,
    monthlyPremiumAds: 0,
    discountPercentage: 15,
  },
  {
    planId: 'enterprise',
    planName: 'Enterprise',
    monthlyFeaturedAds: 5,
    monthlyHighlightAds: 3,
    monthlyPremiumAds: 1,
    discountPercentage: 20,
  },
];

/**
 * Helper Functions
 */

export const getPromotionPrice = (
  tierId: PromotionTierType,
  duration: PromotionDuration,
  addUrgent: boolean = false
): number => {
  const pricing = PROMOTION_PRICING.find(p => p.tierId === tierId && p.duration === duration);
  // A combination without a price is not on sale; it must never come out as free.
  if (!pricing) throw new Error(`No price for ${tierId} for ${duration} days`);
  const basePrice = pricing.price;
  const urgentPrice = addUrgent ? URGENT_MODIFIER.price : 0;
  return basePrice + urgentPrice;
};

export const getPromotionDiscount = (
  tierId: PromotionTierType,
  duration: PromotionDuration
): number => {
  const pricing = PROMOTION_PRICING.find(p => p.tierId === tierId && p.duration === duration);
  return pricing?.discount || 0;
};

export const isPopularOption = (
  tierId: PromotionTierType,
  duration: PromotionDuration
): boolean => {
  const pricing = PROMOTION_PRICING.find(p => p.tierId === tierId && p.duration === duration);
  return pricing?.popular || false;
};

export const getAgencyAllocation = (planId: string): AgencyPlanAllocation | undefined => {
  return AGENCY_PLAN_ALLOCATIONS.find(a => a.planId === planId);
};

export const calculateDiscountedPrice = (
  basePrice: number,
  discountPercentage: number
): number => {
  return basePrice * (1 - discountPercentage / 100);
};
