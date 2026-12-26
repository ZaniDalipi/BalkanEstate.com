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

/** Puts an account back on the free plan. The caller saves it (in its own transaction). */
export const clearUserPlan = (user: Account): void => {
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
  keepLimits: boolean;
  listingOverride: number;
}

/** Writes a plan into every place of the account that is read for it. The caller saves the account. */
export const writePlan = (user: Account, plan: WrittenPlan): void => {
  const { access } = plan;
  user.isSubscribed = true;
  user.subscriptionStatus = 'active';
  user.subscriptionPlan = plan.productId;
  user.subscriptionProductName = plan.productName;
  user.subscriptionSource = 'web';
  user.subscriptionStartedAt = plan.startsAt;
  user.subscriptionExpiresAt = plan.expiresAt;
  user.activeSubscriptionId = plan.subscriptionId;

  user.subscription ??= {} as IUser['subscription'];
  Object.assign(user.subscription, { tier: access.tier, status: 'active', startDate: plan.startsAt, expiresAt: plan.expiresAt });
  if (!plan.keepLimits) {
    const { promotionCoupons: monthly } = access;
    Object.assign(user.subscription, {
      listingsLimit: access.listingsLimit,
      savedSearchesLimit: access.savedSearchesLimit,
      promotionCoupons: { monthly, available: monthly, used: 0, rollover: 0, lastRefresh: new Date() },
      listingsCreatedThisMonth: 0,
      monthResetDate: new Date(),
    });
    user.activeListingsLimit = plan.listingOverride;
  }
  user.markModified('subscription');
  updateOldCopy(user, { isActive: true, expiresAt: plan.expiresAt, totalListingsLimit: user.subscription.listingsLimit });

  // A seller or agent acts in the role they have, not in one left from before
  if (user.role && user.role !== 'buyer') {
    user.activeRole = user.role as IUser['activeRole'];
    user.primaryRole = user.role as IUser['primaryRole'];
  }
};
