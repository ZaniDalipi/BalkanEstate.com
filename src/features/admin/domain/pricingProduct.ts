/**
 * A plan or product as the admin pricing screen edits it, and the rules of
 * that screen: the defaults the edit form fills in, number inputs, moving a
 * feature line, what a save sends, and the price and tier labels.
 */
export interface Product {
  id: string;
  productId: string;
  name: string;
  description?: string;
  type: string;
  tier: string;
  price: number;
  currency: string;
  billingPeriod: string;
  durationDays: number;
  features: string[];
  targetRole: string;
  displayOrder: number;
  badge?: string;
  badgeColor?: string;
  highlighted: boolean;
  isActive: boolean;
  isVisible: boolean;
  hasFreeTrial: boolean;
  trialPeriodDays?: number;
  gracePeriodDays: number;
  listingsLimit: number;
  promotionCoupons: number;
  premiumCoupons: number;
  highlightedCoupons: number;
  featuredCoupons: number;
  agentCoupons: number;
  aiMessagesLimit: number;
  aiInsightsLimit: number;
  imageDescriptionLimit: number;
  savedSearchesLimit: number;
  /** Residence Pass: buildings included per residence. */
  includedBuildings?: number;
  /** Agency plan: free residences per subscription year. */
  residencesPerYear?: number;
  earlyAccessListings?: boolean;
  advancedMarketInsights?: boolean;
  externalProductId?: string;
  externalPriceId?: string;
  // Agency/Enterprise features
  maxActiveSubscriptions?: number;
  cardStyle?: {
    backgroundColor?: string;
    borderColor?: string;
    textColor?: string;
  };
}

/** A product as the edit form starts: missing numbers get their defaults. */
export const productForEditing = (product: Product): Product => ({
  ...product,
  price: product.price ?? 0,
  durationDays: product.durationDays ?? 30,
  displayOrder: product.displayOrder ?? 0,
  trialPeriodDays: product.trialPeriodDays ?? 0,
  gracePeriodDays: product.gracePeriodDays ?? 3,
  listingsLimit: product.listingsLimit ?? 3,
  promotionCoupons: product.promotionCoupons ?? 0,
  premiumCoupons: product.premiumCoupons ?? 0,
  highlightedCoupons: product.highlightedCoupons ?? 0,
  featuredCoupons: product.featuredCoupons ?? 0,
  agentCoupons: product.agentCoupons ?? 0,
  aiMessagesLimit: product.aiMessagesLimit ?? 3,
  aiInsightsLimit: product.aiInsightsLimit ?? 3,
  imageDescriptionLimit: product.imageDescriptionLimit ?? 0,
  savedSearchesLimit: product.savedSearchesLimit ?? 3,
  features: product.features ?? [],
  maxActiveSubscriptions: product.maxActiveSubscriptions ?? 0,
  cardStyle: product.cardStyle ?? { backgroundColor: '', borderColor: '', textColor: '' },
});

/**
 * A typed number for a field with a minimum: empty means the minimum, junk
 * means "leave it" (null), anything else is parsed (whole or decimal) and
 * raised to the minimum.
 */
export const clampedNumberInput = (value: string, min: number, isFloat: boolean): number | null => {
  if (value === '') return min;
  const parsed = isFloat ? parseFloat(value) : parseInt(value, 10);
  if (isNaN(parsed)) return null;
  return Math.max(parsed, min);
};

/** The list with one item swapped up or down; null when it is already at that end. */
export const swapWithNeighbour = <T>(items: T[], index: number, direction: 'up' | 'down'): T[] | null => {
  const newIndex = direction === 'up' ? index - 1 : index + 1;
  if (newIndex < 0 || newIndex >= items.length) return null;
  const next = [...items];
  [next[index], next[newIndex]] = [next[newIndex], next[index]];
  return next;
};

/** What saving a product sends: every editable field, numbers and switches normalized. */
export const productUpdatePayload = (product: Product) => {
  // Only include cardStyle if any value is set
  const cardStyle = product.cardStyle?.backgroundColor ||
    product.cardStyle?.borderColor ||
    product.cardStyle?.textColor
    ? product.cardStyle
    : undefined;

  return {
    name: product.name,
    description: product.description || '',
    type: product.type,
    tier: product.tier || '',
    price: Number(product.price) || 0,
    currency: product.currency,
    billingPeriod: product.billingPeriod,
    durationDays: Number(product.durationDays) || 30,
    features: product.features || [],
    targetRole: product.targetRole,
    displayOrder: Number(product.displayOrder) || 0,
    badge: product.badge || '',
    badgeColor: product.badgeColor || '',
    highlighted: Boolean(product.highlighted),
    isActive: Boolean(product.isActive),
    isVisible: Boolean(product.isVisible),
    hasFreeTrial: Boolean(product.hasFreeTrial),
    trialPeriodDays: Number(product.trialPeriodDays) || 0,
    gracePeriodDays: Number(product.gracePeriodDays) || 0,
    listingsLimit: Number(product.listingsLimit) || 0,
    promotionCoupons: Number(product.promotionCoupons) || 0,
    premiumCoupons: Number(product.premiumCoupons) || 0,
    highlightedCoupons: Number(product.highlightedCoupons) || 0,
    featuredCoupons: Number(product.featuredCoupons) || 0,
    agentCoupons: Number(product.agentCoupons) || 0,
    aiMessagesLimit: Number(product.aiMessagesLimit) || 0,
    aiInsightsLimit: Number(product.aiInsightsLimit) || 0,
    imageDescriptionLimit: Number(product.imageDescriptionLimit) || 0,
    savedSearchesLimit: Number(product.savedSearchesLimit) || 0,
    earlyAccessListings: Boolean(product.earlyAccessListings),
    advancedMarketInsights: Boolean(product.advancedMarketInsights),
    externalProductId: product.externalProductId || '',
    externalPriceId: product.externalPriceId || '',
    // Agency/Enterprise features
    maxActiveSubscriptions: Number(product.maxActiveSubscriptions) || 0,
    cardStyle,
  };
};

/** "€25/mo", "€250/yr", or the period as given. The currency is always shown as euro. */
export const formatPlanPrice = (price: number, _currency: string, billingPeriod: string) =>
  `€${price}/${billingPeriod === 'monthly' ? 'mo' : billingPeriod === 'yearly' ? 'yr' : billingPeriod}`;

export const planTierBadge = (tier: string) => {
  switch (tier) {
    case 'free':
      return 'bg-gray-100 text-gray-800';
    case 'pro':
      return 'bg-green-100 text-green-800';
    case 'agency':
      return 'bg-purple-100 text-purple-800';
    case 'buyer':
      return 'bg-blue-100 text-blue-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};
