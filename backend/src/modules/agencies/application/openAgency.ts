import type { HydratedDocument } from 'mongoose';
import { ENTERPRISE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import type { IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import type { IUser } from '../../../models/User';
import { AGENCY_PLAN_ID, syncAccountPlan } from '../../billing';
import { DEFAULT_SEATS } from '../domain/seats';
import { newCode } from '../infrastructure/codes';
import { linkAccount } from '../infrastructure/accountLink';
import { leaveOthers } from './joinAgency';
import { welcomeAgency } from './welcomeAgency';

type Code = IAgency['agentCoupons'][number];
type AgencyProduct = Awaited<ReturnType<typeof agencyProduct>>;

const agencyProduct = () => Product.findOne({ productId: AGENCY_PLAN_ID }).lean();

const startPlan = async (agency: IAgency, expiresAt: Date, product: AgencyProduct): Promise<Code[]> => {
  const startDate = new Date();
  agency.subscription = { status: 'active', startDate, expiresAt, amount: 1000, currency: 'EUR', autoRenew: true };
  const codes = Array.from({ length: product?.agentCoupons ?? DEFAULT_SEATS }, () => newCode(agency));
  agency.agentCoupons.push(...codes);
  // Its promotion coupons are there from the first day, not from the next month on
  const monthly = product?.promotionCoupons || ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS;
  agency.promotionCoupons = { monthly, available: monthly, used: 0, lastRefresh: startDate } as IAgency['promotionCoupons'];
  await agency.save();
  return codes;
};

/**
 * Starts the plan of an agency that was just made, with its codes and coupons,
 * and gives its owner the owner's plan. A Pro they pay for keeps running next to it.
 */
export const openAgency = async (agency: IAgency, owner: HydratedDocument<IUser>, expiresAt: Date): Promise<{ codes: Code[]; emailSent: boolean }> => {
  await leaveOthers(String(owner._id), agency._id);
  const product = await agencyProduct();
  const codes = await startPlan(agency, expiresAt, product);
  await linkAccount(owner, agency);
  owner.role = 'agent';
  owner.isEnterpriseTier = true;
  await syncAccountPlan(owner, new Date(), agency);
  await owner.save();
  return { codes, emailSent: await welcomeAgency(agency, owner) };
};
