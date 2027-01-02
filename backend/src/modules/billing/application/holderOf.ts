import type { Types } from 'mongoose';
import type { IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import User, { type IUser } from '../../../models/User';
import { isAgencyAgentProduct } from '../../../utils/planListingLimit';
import { extraUsesOf, LISTINGS_ONLINE } from '../../usage/infrastructure/extraUses';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { AGENCY_PLAN_ID, agencyPlanRuns } from '../domain/agencyYear';
import type { HeldPlan, Holder, ListingNumbers, Membership } from '../domain/listingPlan';
import { planKindOf } from '../domain/planAccess';
import { freePlan } from '../infrastructure/freePlan';

const YEAR = 365 * 86_400_000;
const RUNNING = ['active', 'trial', 'grace'];
const RUNNING_OUT = ['pending_cancellation', 'canceled'];

const numbersOf = async (productIds: readonly string[]): Promise<Map<string, ListingNumbers>> => {
  const products = productIds.length > 0
    ? await Product.find({ productId: { $in: productIds } }).select('productId tier billingPeriod listingsLimit agencyListings privateListings').lean() : [];
  return new Map(products.map((product) => [product.productId, product]));
};

const kindOfPlan = (subscription: ISubscription, numbers?: ListingNumbers): string =>
  isAgencyAgentProduct(subscription.productId) ? 'code' : planKindOf(subscription.productId, numbers) ?? 'none';

/** Accounts from before subscriptions had records of their own; everybody else's copy may be out of date. */
const planWithoutRecord = async (userId: unknown, now: Date): Promise<HeldPlan[]> => {
  const user = await User.findById(userId).select('proSubscription').lean();
  const old = user?.proSubscription;
  if (!old?.isActive || (old.expiresAt && old.expiresAt <= now) || await Subscription.exists({ userId })) return [];
  return [{
    id: `account_${String(userId)}`, productId: old.plan ?? 'pro_monthly', startDate: old.startedAt ?? now, expirationDate: old.expiresAt ?? new Date(now.getTime() + YEAR),
    numbers: { tier: 'pro', listingsLimit: old.totalListingsLimit },
  }];
};

/** Every plan somebody has now. A plan they cancelled counts until its date, unless a new one of the same kind runs. */
export const heldPlans = async (userId: unknown, agencyRuns: boolean, now = new Date()): Promise<HeldPlan[]> => {
  const records = await Subscription.find({
    userId: { $in: [userId, String(userId)] }, status: { $in: [...RUNNING, ...RUNNING_OUT] }, expirationDate: { $gt: now },
  }).sort({ expirationDate: -1 });
  if (records.length === 0) return planWithoutRecord(userId, now);
  const numbers = await numbersOf(records.map((record) => record.productId));
  const kind = (record: ISubscription) => kindOfPlan(record, numbers.get(record.productId));
  const runningKinds = new Set(records.filter(({ status }) => RUNNING.includes(status)).map(kind));
  return records
    .filter((record) => RUNNING.includes(record.status) || !runningKinds.has(kind(record)))
    .filter((record) => kind(record) !== 'code' || agencyRuns || record.keepsWithoutAgency === true)
    .map((record) => ({
      id: String(record._id), productId: record.productId, startDate: record.startDate, expirationDate: record.expirationDate,
      numbers: numbers.get(record.productId) ?? null,
    }));
};

type AgencyPlan = Pick<IAgency, '_id' | 'ownerId' | 'subscription'>;

export const membershipIn = async (agency: AgencyPlan, userId: unknown, now = new Date()): Promise<Membership> => {
  const expiresAt = agency.subscription?.expiresAt ? new Date(agency.subscription.expiresAt) : now;
  return {
    agencyId: String(agency._id), isOwner: String(agency.ownerId) === String(userId), runs: agencyPlanRuns(agency, now),
    startDate: agency.subscription?.startDate ? new Date(agency.subscription.startDate) : now, expiresAt,
    numbers: (await numbersOf([AGENCY_PLAN_ID])).get(AGENCY_PLAN_ID) ?? null,
  };
};

export interface HolderAccount extends Holder { userId: Types.ObjectId }

/** Everything that decides how many listings somebody may post: their plans and their agency. */
export const holderOf = async (user: Pick<IUser, '_id'>, now = new Date()): Promise<HolderAccount> => {
  const agency = await memberAgencyOf(user._id);
  const membership = agency ? await membershipIn(agency, user._id, now) : null;
  const [plans, free, added] = await Promise.all([heldPlans(user._id, membership?.runs === true, now), freePlan(), extraUsesOf(user._id, LISTINGS_ONLINE, now)]);
  return { userId: user._id as Types.ObjectId, plans, membership, freeListings: free.listings + added };
};
