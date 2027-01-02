import Subscription from '../infrastructure/models/Subscription';
import { User } from '../../users/models';
import { AppError } from '../../../shared/http/coded';
import { CANCELED_BY_USER } from '../domain/plan';

/** Ends the plan with the paid period: access stays until then, and until then the person can change their mind. */
export const cancelOwnSubscription = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw AppError.notFound('User not found');
  await Subscription.updateMany(
    { userId, status: { $in: ['active', 'grace'] } },
    { $set: { status: 'canceled', canceledAt: new Date(), cancellationReason: CANCELED_BY_USER, autoRenewing: false } },
  );
  user.subscriptionStatus = 'canceled';
  if (!user.subscriptionExpiresAt || user.subscriptionExpiresAt <= new Date()) {
    user.isSubscribed = false;
    user.subscriptionPlan = 'free';
  }
  await user.save();
  return {
    isSubscribed: user.isSubscribed, subscriptionPlan: user.subscriptionPlan,
    subscriptionExpiresAt: user.subscriptionExpiresAt, subscriptionStatus: user.subscriptionStatus,
  };
};
