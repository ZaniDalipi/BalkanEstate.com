import { AGENCY_AGENT_LIMITS, ENTERPRISE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../../config/subscriptionConstants';
import Product from '../../../models/Product';
import { limitFromProductId } from '../../../utils/planLimits';
import { AGENCY_AGENT_PRODUCT_ID } from '../../../utils/planListingLimit';
import { AGENCY_PLAN_ID } from '../domain/agencyYear';
import { freePlan, FREE_PRODUCT_ID } from '../infrastructure/freePlan';

/** What a plan allows, for texts that name a number. -1 is unlimited. */
export interface ShownNumbers {
  listings: number;
  /** As a private seller while in an agency. */
  privateListings: number;
  savedSearches: number;
  aiMessages: number;
  aiInsights: number;
  promotionCoupons: number;
  /** Agents with a code or without a plan of their own. */
  seats: number;
}
export type ShownPlan = 'free' | 'pro' | 'proYearly' | 'buyer' | 'agency' | 'agencyAgent';
/** Used while the database has no such number. */
type Otherwise = Partial<Pick<ShownNumbers, 'listings' | 'privateListings' | 'promotionCoupons' | 'seats'>>;

const numbersOf = async (productId: string, otherwise: Otherwise): Promise<ShownNumbers> => {
  const [product, savedSearches, aiMessages, aiInsights] = await Promise.all([
    Product.findOne({ productId }).select('listingsLimit privateListings promotionCoupons agentCoupons').lean(),
    limitFromProductId(productId, 'SAVED_SEARCHES'), limitFromProductId(productId, 'AI_MESSAGES'), limitFromProductId(productId, 'AI_INSIGHTS'),
  ]);
  return {
    listings: product?.listingsLimit ?? otherwise.listings ?? 0,
    privateListings: product?.privateListings ?? otherwise.privateListings ?? 0,
    promotionCoupons: product?.promotionCoupons ?? otherwise.promotionCoupons ?? 0,
    seats: product?.agentCoupons || otherwise.seats || 0,
    savedSearches, aiMessages, aiInsights,
  };
};

/** The plans as staff set them, read the same way as the limits that are enforced. */
export const planNumbers = async (): Promise<Record<ShownPlan, ShownNumbers>> => {
  const { MONTHLY, YEARLY } = PRO_TIER_LIMITS;
  const { LISTINGS, PRIVATE_LISTINGS, PROMOTION_COUPONS, TEAM_MEMBERS } = ENTERPRISE_TIER_LIMITS;
  const { listings } = await freePlan();
  const [free, pro, proYearly, buyer, agency, agencyAgent] = await Promise.all([
    numbersOf(FREE_PRODUCT_ID, { listings }),
    numbersOf('pro_monthly', { listings: MONTHLY.LISTINGS, privateListings: MONTHLY.PRIVATE_LISTINGS, promotionCoupons: MONTHLY.PROMOTION_COUPONS }),
    numbersOf('pro_yearly', { listings: YEARLY.LISTINGS, privateListings: YEARLY.PRIVATE_LISTINGS, promotionCoupons: YEARLY.PROMOTION_COUPONS }),
    numbersOf('buyer_monthly', { listings }),
    numbersOf(AGENCY_PLAN_ID, { listings: LISTINGS, privateListings: PRIVATE_LISTINGS, promotionCoupons: PROMOTION_COUPONS, seats: TEAM_MEMBERS }),
    numbersOf(AGENCY_AGENT_PRODUCT_ID, { listings: AGENCY_AGENT_LIMITS.LISTINGS_PER_MONTH }),
  ]);
  return { free, pro, proYearly, buyer: { ...buyer, listings: Math.max(buyer.listings, listings) }, agency, agencyAgent };
};
