import type { Plan, ProductData } from './subscriptionTypes';

const GREY = 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)';

/** The free plan (not in the products collection). */
export const FREE_PLAN: Plan = {
  id: 'free',
  name: 'Free',
  price: 0,
  period: 'forever',
  periodMonths: 0,
  features: ['3 active listings', '3 saved searches', '3 AI messages', '3 generate insights', 'Basic property details'],
  listingLimit: 3,
  color: GREY,
  tier: 0,
  savedSearchesLimit: 3,
  promotionCouponsMonthly: 0,
  aiMessagesLimit: 3,
  analyticsLevel: 'basic',
  supportType: 'email',
};

/**
 * The agency agent plan (obtained by redeeming an agency coupon, not purchasable).
 * Only used when the products request did not return it.
 */
export const AGENCY_AGENT_PLAN: Plan = {
  id: 'agency_agent_yearly',
  name: 'Agency Pro',
  price: 0,
  period: 'month',
  periodMonths: 1,
  features: ['30 active listings per month', 'Unlimited saved searches', 'Unlimited AI chat', 'Full analytics', 'Agency team support'],
  listingLimit: 30,
  color: 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
  tier: 2,
  badge: 'Agency Member',
  badgeColor: 'emerald',
  savedSearchesLimit: 'unlimited',
  promotionCouponsMonthly: 'shared',
  aiMessagesLimit: 'unlimited',
  analyticsLevel: 'full',
  supportType: 'agency',
};

const PERIOD_TO_MONTHS: Record<string, number> = {
  monthly: 1,
  yearly: 12,
  weekly: 0.25,
  quarterly: 3,
  one_time: 0,
};

/** Listing limits by product id, used when the product carries none. */
const LISTING_LIMITS: Record<string, number> = {
  free: 3,
  seller_pro_monthly: 20,
  seller_pro_yearly: 250,
  seller_enterprise_yearly: 750,
  free_tier: 3,
  pro_monthly: 20,
  pro_yearly: 250,
  agency_yearly: 750,
  buyer_monthly: 0,
  agency_agent_yearly: 30,
};

/** Card colours by product id (inline styles, so Tailwind cannot purge them). */
const PLAN_COLORS: Record<string, string> = {
  free: GREY,
  buyer_monthly: 'linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%)',
  buyer_pro_monthly: 'linear-gradient(135deg, #3b82f6 0%, #4f46e5 100%)',
  buyer_pro_yearly: 'linear-gradient(135deg, #6366f1 0%, #9333ea 100%)',
  seller_pro_monthly: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
  seller_pro_yearly: 'linear-gradient(135deg, #a855f7 0%, #9333ea 100%)',
  seller_enterprise_yearly: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
  agency_yearly: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
  agency_agent_yearly: 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
};

/** Plan tiers by product id: 0 free, 1 pro monthly, 2 pro yearly / agency agent, 3 enterprise. */
const PLAN_TIERS: Record<string, number> = {
  free: 0,
  buyer_monthly: 1,
  buyer_pro_monthly: 1,
  buyer_pro_yearly: 2,
  seller_pro_monthly: 1,
  pro_monthly: 1,
  seller_pro_yearly: 2,
  pro_yearly: 2,
  seller_enterprise_yearly: 3,
  agency_yearly: 3,
  agency_agent_yearly: 2,
};

/** A product as a plan: the product's own values, with fallbacks only where it has none. */
export function productToPlan(product: ProductData): Plan {
  const tier = PLAN_TIERS[product.productId] || 0;
  const isPro = tier >= 1;
  const isEnterprise = tier >= 3;
  const savedSearches = product.savedSearchesLimit;
  const aiMessages = product.aiMessagesLimit;
  return {
    id: product.productId,
    name: product.name,
    price: product.price,
    period: product.billingPeriod === 'yearly' ? 'year' : product.billingPeriod === 'monthly' ? 'month' : product.billingPeriod,
    periodMonths: PERIOD_TO_MONTHS[product.billingPeriod] || 1,
    features: product.features,
    listingLimit: product.listingsLimit ?? LISTING_LIMITS[product.productId] ?? 3,
    color: PLAN_COLORS[product.productId] || GREY,
    tier,
    badge: product.badge,
    badgeColor: product.badgeColor,
    highlighted: product.highlighted,
    // -1 means unlimited
    savedSearchesLimit: savedSearches === -1 ? 'unlimited' : (savedSearches ?? 3),
    promotionCouponsMonthly: product.promotionCoupons ?? 0,
    aiMessagesLimit: aiMessages === -1 ? 'unlimited' : (aiMessages ?? 3),
    // Tier-based, not stored with the product
    analyticsLevel: isEnterprise ? 'full' : isPro ? 'advanced' : 'basic',
    supportType: isEnterprise ? 'priority' : isPro ? 'priority' : 'email',
  };
}

/** Plans by product id: the free and agency-agent fallbacks, overridden by the products. */
export function buildPlans(products: ProductData[]): Record<string, Plan> {
  const plans: Record<string, Plan> = { free: FREE_PLAN, agency_agent_yearly: AGENCY_AGENT_PLAN };
  products.forEach((product) => { plans[product.productId] = productToPlan(product); });
  return plans;
}

/** The seller, buyer and agent product lists as one list: the first list wins for a repeated product id. */
export function mergeProductLists(lists: ProductData[][]): ProductData[] {
  const all: ProductData[] = [];
  const seen = new Set<string>();
  lists.forEach((list, index) => {
    list.forEach((product) => {
      if (index > 0 && seen.has(product.productId)) return;
      all.push(product);
      seen.add(product.productId);
    });
  });
  return all;
}

/** The enterprise (agency owner) product. */
export const agencyOwnerProduct = (products: ProductData[]): ProductData | null =>
  products.find((p) => p.productId === 'agency_yearly' || p.productId === 'seller_enterprise_yearly') || null;

/** Team size of an agency: the enterprise product's agent slots (5 when unknown) plus the owner. */
export const enterpriseMaxAgents = (products: ProductData[]): number =>
  (agencyOwnerProduct(products)?.teamMembersLimit ?? 5) + 1;
