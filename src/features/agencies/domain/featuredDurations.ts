/** The featured-agency plans: the four durations, their built-in prices and the database's overrides. */

export const FEATURED_DURATIONS = [7, 14, 28, 90] as const;
export type FeaturedDuration = (typeof FEATURED_DURATIONS)[number];

export interface FeaturedPlanOption {
  price: number;
  label: string;
  productId: string;
  badge?: string;
  highlighted?: boolean;
  features: string[];
}

/** The translated texts the plans show. */
export interface FeaturedPlanLabels {
  week1: string;
  weeks2: string;
  weeks4: string;
  days90: string;
  popular: string;
  bestValue: string;
}

/** The fields of a product the plans read. */
export interface FeaturedProduct {
  productId: string;
  price: number;
  features?: string[];
  badge?: string;
  highlighted?: boolean;
}

/** Whether a product is one of the featured-agency plans. */
export const isFeaturedProduct = (product: { productId?: string }) =>
  product.productId?.startsWith('featured_agency_') === true;

/**
 * The plan per duration: the built-in price, label, badge and highlight,
 * replaced by a matching product's price and features (and its badge and
 * highlight when it has them).
 */
export function buildFeaturedPlans(labels: FeaturedPlanLabels, featuredProducts: FeaturedProduct[]): Record<number, FeaturedPlanOption> {
  const defaults: Record<number, FeaturedPlanOption> = {
    7: { price: 6.99, label: labels.week1, productId: 'featured_agency_7days', features: [] },
    14: { price: 11.99, label: labels.weeks2, productId: 'featured_agency_14days', features: [] },
    28: { price: 24.99, label: labels.weeks4, productId: 'featured_agency_28days', badge: labels.popular, highlighted: true, features: [] },
    90: { price: 49.99, label: labels.days90, productId: 'featured_agency_90days', badge: labels.bestValue, features: [] },
  };

  for (const product of featuredProducts) {
    const match = product.productId.match(/featured_agency_(\d+)days/);
    if (match) {
      const days = parseInt(match[1]);
      if (defaults[days]) {
        defaults[days].price = product.price;
        defaults[days].features = product.features || [];
        if (product.badge) defaults[days].badge = product.badge;
        if (product.highlighted !== undefined) defaults[days].highlighted = product.highlighted;
      }
    }
  }

  return defaults;
}

/** Subscribing is possible only with a coupon that makes the plan free. */
export const isFreeWithCoupon = (couponApplied: boolean, finalPrice: number | null) => couponApplied && finalPrice === 0;
