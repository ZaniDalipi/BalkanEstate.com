import type { HydratedDocument, Types } from 'mongoose';
import type { IAgency } from '../../../models/Agency';
import { PRO_TIER_LIMITS } from '../../../config/subscriptionConstants';
import Product from '../../../models/Product';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import type { IUser } from '../../../models/User';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { AGENCY_PLAN_ID, agencyPlanRuns } from '../domain/agencyYear';
import { planAccess } from '../domain/planAccess';
import { freeAccess } from '../infrastructure/freePlan';
import { clearUserPlan, writePlan } from '../infrastructure/userPlan';
import { currentSubscriptionOf } from './currentSubscription';

type Account = HydratedDocument<IUser> | IUser;
type AgencyOf = Pick<IAgency, 'ownerId' | 'subscription'>;

/** The owner of a running agency has its plan, also when it was started for the agency only. */
const ownerPlan = async (user: Account, agency: AgencyOf): Promise<ISubscription> => {
  const token = `agency_owner_${String(user._id)}`;
  const { startDate, expiresAt } = agency.subscription;
  return Subscription.findOneAndUpdate(
    { store: 'agency_creation', transactionId: token },
    {
      $set: { userId: user._id, productId: AGENCY_PLAN_ID, status: 'active', expirationDate: expiresAt, renewalDate: expiresAt },
      $setOnInsert: { purchaseToken: token, startDate: startDate ?? new Date(), autoRenewing: false, price: 0, currency: 'EUR', isAcknowledged: true },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

const planOf = async (user: Account, agency: AgencyOf | null, now: Date): Promise<ISubscription | null> => {
  const current = await currentSubscriptionOf(user, now, agency);
  if (!agency || String(agency.ownerId) !== String(user._id) || !agencyPlanRuns(agency, now)) return current;
  const access = current ? planAccess(current.productId, null, { isMember: true, isOwner: true }) : null;
  return access?.tier === 'agency_owner' ? current : ownerPlan(user, agency);
};

/** Accounts from before plans had records of their own. */
const hasOldPlan = async (user: Account, now: Date): Promise<boolean> => {
  const { isActive, expiresAt } = user.proSubscription ?? {};
  return !!isActive && (!expiresAt || expiresAt > now) && !(await Subscription.exists({ userId: { $in: [user._id, String(user._id)] } }));
};

const showOldPlan = (user: Account): void => {
  if (user.subscription && user.subscription.tier !== 'free') return;
  user.subscription = {
    ...user.subscription, tier: 'pro', status: 'active', expiresAt: user.proSubscription?.expiresAt,
    listingsLimit: user.proSubscription?.totalListingsLimit || PRO_TIER_LIMITS.MONTHLY.LISTINGS, savedSearchesLimit: PRO_TIER_LIMITS.MONTHLY.SAVED_SEARCHES,
  } as IUser['subscription'];
  user.planEndedAt = undefined;
};

/** An account without a plan shows the Free plan as staff set it now. */
const showFreeNumbers = async (user: Account): Promise<void> => {
  if (!user.subscription) return;
  const { listingsLimit, savedSearchesLimit } = await freeAccess();
  // 0 is kept: an agent who registers starts without listings of their own here
  Object.assign(user.subscription, { savedSearchesLimit, ...(user.subscription.listingsLimit ? { listingsLimit } : {}) });
};

/**
 * Writes the plan somebody really has now into their account, or the free one.
 * Whoever gives, ends or changes a plan calls this, so that no two places can
 * disagree. The caller saves the account.
 */
export const syncAccountPlan = async (user: Account, now = new Date(), memberOf?: AgencyOf | null): Promise<ISubscription | null> => {
  const agency = memberOf === undefined ? await memberAgencyOf(user._id) : memberOf;
  const plan = await planOf(user, agency, now);
  if (!plan) {
    if (await hasOldPlan(user, now)) { showOldPlan(user); return null; }
    const pointsTo = user.activeSubscriptionId;
    if (user.isSubscribed || (user.subscription && user.subscription.tier !== 'free')) clearUserPlan(user, now);
    await showFreeNumbers(user);
    // A payment that is late still ends with its own message
    if (pointsTo && await Subscription.exists({ _id: pointsTo, status: { $in: ['active', 'grace'] } })) user.activeSubscriptionId = pointsTo;
    return null;
  }
  const [product, free] = await Promise.all([Product.findOne({ productId: plan.productId }).lean(), freeAccess()]);
  const isOwner = !!agency && String(agency.ownerId) === String(user._id);
  const access = planAccess(plan.productId, product, { isMember: !!agency || plan.keepsWithoutAgency === true, isOwner }, free);
  writePlan(user, {
    productId: plan.productId, productName: product?.name ?? plan.productId, startsAt: plan.startDate, expiresAt: plan.expirationDate,
    subscriptionId: plan._id as Types.ObjectId, access, source: plan.store,
    status: plan.status === 'canceled' || plan.status === 'pending_cancellation' ? 'pending_cancellation' : (plan.status as 'active' | 'trial' | 'grace'),
    keepLimits: user.subscription?.tier === access.tier && !!user.subscription?.promotionCoupons,
  });
  return plan;
};
