import Product from '../infrastructure/models/Product';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { User } from '../../users/models';
import { AppError } from '../../../shared/http/coded';
import { canUndoCancellation } from '../domain/plan';

/**
 * Takes a cancellation back while the paid time still runs. It never adds
 * time: a plan that ended has to be bought again.
 */
export const undoCancellation = async (userId: string, productId: string) => {
  const subscription = await Subscription.findOne({ userId, productId }).sort({ expirationDate: -1 });
  if (!subscription) throw AppError.notFound('No previous subscription found for this product');
  if (!canUndoCancellation(subscription, new Date())) {
    throw new AppError(402, 'PAYMENT_REQUIRED', 'This plan has ended. Please subscribe again to use it.');
  }
  const previousStatus = subscription.status;
  subscription.status = 'active';
  subscription.canceledAt = undefined;
  subscription.cancellationReason = undefined;
  subscription.willCancelAt = undefined;
  await subscription.save();

  const user = await User.findById(userId);
  if (user) {
    user.isSubscribed = true;
    user.subscriptionStatus = 'active';
    user.subscriptionPlan = productId;
    user.subscriptionExpiresAt = subscription.expirationDate;
    if (user.subscription) { user.subscription.status = 'active'; user.markModified('subscription'); }
    await user.save();
  }
  await SubscriptionEvent.create({
    subscriptionId: subscription._id, userId, eventType: 'subscription_reactivated', store: 'web',
    previousStatus, newStatus: 'active', metadata: { productId, expiresAt: subscription.expirationDate },
  });
  const product = await Product.findOne({ productId }).select('name').lean();
  return { id: subscription._id, status: 'active', plan: productId, expiresAt: subscription.expirationDate, productName: product?.name ?? productId };
};
