import { FREE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import type { PlanAccess } from '../domain/planAccess';
import Product, { type IProduct } from '../../../models/Product';

export const FREE_PRODUCT_ID = 'free_tier';

/** What an account has without a plan. */
export interface FreePlan { listings: number; savedSearches: number; promotionCoupons: number; product: Partial<IProduct> | null }

/** The same, in the form of a plan. */
export const freeAccess = async (): Promise<PlanAccess> => {
  const { listings, savedSearches, promotionCoupons } = await freePlan();
  return { tier: 'free', listingsLimit: listings, savedSearchesLimit: savedSearches, promotionCoupons };
};

const numberOr = (value: unknown, otherwise: number): number => (typeof value === 'number' ? value : otherwise);

/** As staff set the Free plan; the numbers in the code only count while the database has no Free plan. */
export const freePlan = async (): Promise<FreePlan> => {
  const product = await Product.findOne({ productId: FREE_PRODUCT_ID }).lean<Partial<IProduct> | null>();
  return {
    listings: numberOr(product?.listingsLimit, FREE_TIER_LIMITS.LISTINGS),
    savedSearches: numberOr(product?.savedSearchesLimit, FREE_TIER_LIMITS.SAVED_SEARCHES),
    promotionCoupons: numberOr(product?.promotionCoupons, FREE_TIER_LIMITS.PROMOTION_COUPONS),
    product,
  };
};
