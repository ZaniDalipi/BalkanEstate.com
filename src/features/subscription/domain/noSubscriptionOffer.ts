import { replacePlaceholders, type ProductValues } from '@/src/shared/utils/featurePlaceholders';
import type { ProductData } from './subscriptionTypes';

const BUYER_FALLBACK = ['Instant Property Alerts', 'Unlimited Saved Searches', 'Early Access to Listings', 'Advanced Market Insights'];
const SELLER_FALLBACK = ['{listingsLimit} listings per month', '3 Promo Coupons/Month', 'Unlimited AI Chat', '20 Insights/Month'];

/**
 * The four benefits shown to someone without a plan: from the buyer plan for a
 * buyer, the yearly seller plan otherwise (placeholders filled), or a fixed list
 * when that product is missing.
 */
export function noSubscriptionBenefits(products: ProductData[], isBuyer: boolean): string[] {
  const featured = isBuyer
    ? products.find((p) => p.productId === 'buyer_monthly') || products.find((p) => p.targetRole === 'buyer')
    : products.find((p) => p.productId === 'seller_pro_yearly')
      || products.find((p) => p.productId === 'pro_yearly')
      || products.find((p) => p.targetRole === 'seller' && p.billingPeriod === 'yearly');
  const raw = featured?.features?.slice(0, 4) ?? (isBuyer ? BUYER_FALLBACK : SELLER_FALLBACK);
  return featured ? raw.map((b) => replacePlaceholders(b, featured as ProductValues)) : raw;
}
