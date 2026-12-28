import type { HydratedDocument, Types } from 'mongoose';
import { FREE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import type { IUser } from '../../../models/User';
import type { PlanAccess } from '../domain/planAccess';

type Account = HydratedDocument<IUser> | IUser;

/** The older copy of the plan, which posting a listing makes and older checks still read. */
const updateOldCopy = (user: Account, change: Partial<NonNullable<IUser['proSubscription']>>): void => {
  if (!user.proSubscription) return;
  Object.assign(user.proSubscription, change);
  user.markModified('proSubscription');
};

const DAY = 86_400_000;

/** Never further back than a day, so that an account from before this was kept still has its whole notice. */
const endedAt = (user: Account, now: Date): Date =>
  new Date(Math.min(now.getTime(), Math.max(now.getTime() - DAY, new Date(user.subscription?.expiresAt ?? now).getTime())));

/** Puts an account back on the free plan. The caller saves it (in its own transaction). */
export const clearUserPlan = (user: Account, now = new Date()): void => {
  if (user.subscription && user.subscription.tier !== 'free') user.planEndedAt = endedAt(user, now);
  user.isSubscribed = false;
  user.subscriptionStatus = 'expired';
  user.subscriptionPlan = undefined;
  user.subscriptionProductName = undefined;
  user.subscriptionSource = undefined;
  user.activeSubscriptionId = undefined;
  if (user.subscription) {
    user.subscription.tier = 'free';
    user.subscription.status = 'expired';
    user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS;
    user.subscription.savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;
    user.subscription.expiresAt = undefined;
    user.markModified('subscription');
  }
  user.activeListingsLimit = FREE_TIER_LIMITS.LISTINGS;
  updateOldCopy(user, { isActive: false });
};

export interface WrittenPlan {
  productId: string;
  productName: string;
  startsAt: Date;
  expiresAt: Date;
  subscriptionId: Types.ObjectId;
  access: PlanAccess;
  /** Only new dates: this month's coupons stay as they are. */
  keepLimits: boolean;
  /** Where it was bought; staff and the site itself give plans on the web. */
  source?: string;
  status?: IUser['subscription']['status'];
}

/** Writes a plan into every place of the account that is read for it. The caller saves the account. */
export const writePlan = (user: Account, plan: WrittenPlan): void => {
  const { access } = plan;
  // Buyer Pro has no more listings than a free account, so a Pro that ended before it still counts as ended
  if (access.tier !== 'buyer') user.planEndedAt = undefined;
  else if (user.subscription && !['free', 'buyer'].includes(user.subscription.tier)) user.planEndedAt = endedAt(user, new Date());
  user.isSubscribed = true;
  user.subscriptionStatus = plan.status === 'grace' ? 'grace' : 'active';
  user.subscriptionPlan = plan.productId;
  user.subscriptionProductName = plan.productName;
  user.subscriptionSource = plan.source === 'google' || plan.source === 'apple' ? plan.source : 'web';
  user.subscriptionStartedAt = plan.startsAt;
  user.subscriptionExpiresAt = plan.expiresAt;
  user.activeSubscriptionId = plan.subscriptionId;

  user.subscription ??= {} as IUser['subscription'];
  Object.assign(user.subscription, { tier: access.tier, status: plan.status ?? 'active', startDate: plan.startsAt, expiresAt: plan.expiresAt });
  // Always as staff set them now; what somebody has left is counted elsewhere
  Object.assign(user.subscription, { listingsLimit: access.listingsLimit, savedSearchesLimit: access.savedSearchesLimit });
  if (!plan.keepLimits) {
    const { promotionCoupons: monthly } = access;
    Object.assign(user.subscription, {
      promotionCoupons: { monthly, available: monthly, used: 0, rollover: 0, lastRefresh: new Date() },
      listingsCreatedThisMonth: 0,
      monthResetDate: new Date(),
    });
  }
  user.activeListingsLimit = access.listingsLimit;
  user.markModified('subscription');
  updateOldCopy(user, { isActive: true, expiresAt: plan.expiresAt, totalListingsLimit: user.subscription.listingsLimit });

  // A seller or agent acts in the role they have, not in one left from before
  if (user.role && user.role !== 'buyer') {
    user.activeRole = user.role as IUser['activeRole'];
    user.primaryRole = user.role as IUser['primaryRole'];
  }
};
