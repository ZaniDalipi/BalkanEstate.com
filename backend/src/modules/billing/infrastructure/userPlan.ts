import type { HydratedDocument } from 'mongoose';
import { FREE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import type { IUser } from '../../../models/User';

/** Puts an account back on the free plan. The caller saves it (in its own transaction). */
export const clearUserPlan = (user: HydratedDocument<IUser> | IUser): void => {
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
    user.subscription.expiresAt = undefined;
    user.markModified('subscription');
  }
  user.activeListingsLimit = FREE_TIER_LIMITS.LISTINGS;
};
