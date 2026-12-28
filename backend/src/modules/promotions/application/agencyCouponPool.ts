import type { IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import { AGENCY_PLAN_ID, agencyPlanRuns } from '../../billing/domain/agencyYear';
import { agencyCoupons } from './monthlyCoupons';

export interface CouponPool { monthly: number; used: number; available: number }

/**
 * What an agency has of its shared coupons this month, counted from the codes
 * themselves. Codes that are still missing this month are made here.
 */
export const agencyCouponPool = async (agency: Pick<IAgency, 'ownerId' | 'subscription' | 'promotionCoupons'>): Promise<CouponPool> => {
  if (!agencyPlanRuns(agency, new Date())) return { monthly: 0, used: 0, available: 0 };
  const plan = await Product.findOne({ productId: AGENCY_PLAN_ID }).lean();
  const { used, usable } = await agencyCoupons(String(agency.ownerId), plan, agency.subscription.expiresAt);
  return { monthly: used + usable.length, used, available: usable.length };
};
