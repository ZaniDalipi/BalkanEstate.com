import type { Request } from 'express';
import { User, type IUser } from '../../users/models';
import { AppError, handle } from '../../../shared/http/coded';
import { readFields, text } from '../../../shared/validation';
import { cancelOwnSubscription } from '../application/cancelOwnSubscription';
import { undoCancellation } from '../application/undoCancellation';

const idOf = (req: Request): string => {
  const id = (req.user as IUser | undefined)?._id;
  if (!id) throw AppError.unauthorized('User not authenticated');
  return String(id);
};

/** GET /api/payments/subscription-status */
export const getSubscriptionStatus = handle(async (req, res) => {
  const user = await User.findById(idOf(req));
  if (!user) throw AppError.notFound('User not found');
  res.status(200).json({
    isSubscribed: user.isSubscribed,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionProductName: user.subscriptionProductName,
    subscriptionSource: user.subscriptionSource,
    subscriptionExpiresAt: user.subscriptionExpiresAt,
    subscriptionStatus: user.subscriptionStatus,
    hasActiveSubscription: user.hasActiveSubscription(),
    canAccessPremium: user.canAccessPremiumFeatures(),
  });
}, 'Error getting subscription status');

/** POST /api/payments/cancel-subscription */
export const cancelSubscription = handle(async (req, res) => {
  const user = await cancelOwnSubscription(idOf(req));
  res.status(200).json({ message: 'Subscription will be cancelled at the end of the current billing period', user });
}, 'Error cancelling subscription');

/** POST /api/payments/reactivate-subscription */
export const reactivateSubscription = handle(async (req, res) => {
  const { productId } = readFields(req.body, { productId: text({ max: 100 }) });
  const subscription = await undoCancellation(idOf(req), productId);
  res.status(200).json({ success: true, message: 'Subscription reactivated successfully', subscription });
}, 'Error reactivating subscription');

/** GET /api/payments/customer-portal */
export const getCustomerPortal = handle(async () => {
  throw AppError.notFound('Customer portal not available');
}, 'Error getting customer portal');
