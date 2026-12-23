import { replacePlaceholders, type ProductValues } from '@/src/shared/utils/featurePlaceholders';
import type { UpgradeOptionRaw } from './upgrades';
import type { ProductData } from './subscriptionTypes';

/** An upgrade offer as its card shows it. */
export interface UpgradeOption {
  key: string;
  planName: string;
  description?: string;
  price: number;
  period: 'month' | 'year';
  badge?: string;
  isEnterprise?: boolean;
  isHighlighted?: boolean;
  listingsLimit: number;
  promoCoupons: number;
  features: string[];
  savings?: string;
  originalPrice?: number;
}

type ProductLimits = Pick<ProductData, 'productId' | 'listingsLimit' | 'promotionCoupons' | 'description'> & ProductValues;

/** Enterprise cards list the agency features; the numbers come from the product, in place of the placeholders. */
const ENTERPRISE_FEATURES = [
  '{listingsLimit} listings per month',
  'Create Your Own Agency',
  '{agentCoupons} Agent Invitation Coupons',
  'Unlimited Saved Searches',
  'Full Analytics Dashboard',
  'Priority Support',
  'Monthly Promotion Coupons',
  'Team Management Tools',
];

/**
 * The upgrade cards: the plan with its pro-rated price and the product's limits.
 * Offers with a missing key, a negative price or no pricing are left out.
 * Enterprise cards list the agency features instead of the plan's own. Listing
 * numbers in any product text come from the database limit.
 */
export function toUpgradeCards(
  raw: UpgradeOptionRaw[],
  products: ProductLimits[],
  agencyOwnerProduct: ProductLimits | null | undefined,
): UpgradeOption[] {
  return raw.flatMap(({ key, plan, pricing }): UpgradeOption[] => {
    if (!key || !plan || typeof plan.price !== 'number' || plan.price < 0) return [];
    if (!pricing || typeof pricing.finalPrice !== 'number' || pricing.finalPrice < 0) return [];
    const product = products.find((p) => p?.productId === key);
    const isEnterprise = key.includes('enterprise') || key.includes('agency_yearly');
    const values: ProductValues = {
      ...product,
      listingsLimit: product?.listingsLimit ?? agencyOwnerProduct?.listingsLimit ?? plan.listingLimit,
    };
    const features = (isEnterprise ? ENTERPRISE_FEATURES : Array.isArray(plan.features) ? plan.features : [])
      .filter((f) => typeof f === 'string' && f.length > 0)
      .map((f) => replacePlaceholders(f, values))
      .slice(0, 10);
    return [{
      key,
      planName: String(plan.name || 'Plan'),
      description: product?.description ? replacePlaceholders(product.description, values) : undefined,
      price: Math.max(0, pricing.finalPrice),
      period: plan.period === 'year' ? 'year' : 'month',
      badge: plan.badge,
      isEnterprise,
      isHighlighted: plan.highlighted || isEnterprise,
      listingsLimit: Math.max(0, product?.listingsLimit ?? plan.listingLimit ?? 0),
      promoCoupons: Math.max(0, product?.promotionCoupons ?? 0),
      features,
      savings: pricing.savings || undefined,
      originalPrice: pricing.originalPrice && pricing.originalPrice > pricing.finalPrice ? pricing.originalPrice : undefined,
    }];
  });
}
