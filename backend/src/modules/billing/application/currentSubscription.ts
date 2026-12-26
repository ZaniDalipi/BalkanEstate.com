import Subscription, { type ISubscription } from '../../../models/Subscription';
import type { IUser } from '../../../models/User';

const RUNNING = ['active', 'trial', 'grace'];
/** Ended by the person, but paid for: it still counts until the date. */
const RUNNING_OUT = ['pending_cancellation', 'canceled'];

/**
 * The plan an account has now. With several running, the one the account points
 * to wins (the last one bought or given); without that, the one that lasts longest.
 */
export const currentSubscriptionOf = async (
  user: Pick<IUser, '_id' | 'activeSubscriptionId'>,
  now = new Date(),
): Promise<ISubscription | null> => {
  for (const status of [RUNNING, RUNNING_OUT]) {
    const running = await Subscription.find({
      userId: { $in: [user._id, String(user._id)] }, status: { $in: status }, expirationDate: { $gt: now },
    }).sort({ expirationDate: -1 });
    if (running.length > 0) {
      return running.find((one) => String(one._id) === String(user.activeSubscriptionId)) ?? running[0];
    }
  }
  return null;
};
