import { Request, Response } from 'express';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import Product from '../infrastructure/models/Product';
import { User } from '../../users/models';
import { getGooglePlayService } from '../infrastructure/googlePlayService';
import { subscriptionLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { canUndoCancellation } from '../domain/plan';

/**
 * @desc    Cancel a subscription
 * @route   POST /api/subscriptions/:id/cancel
 * @access  Private
 */
export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const subscription = await Subscription.findOne({ _id: id, userId });

    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    if (subscription.status === 'canceled' || subscription.status === 'expired') {
      res.status(400).json({ message: 'Subscription is already canceled or expired' });
      return;
    }

    // Cancel with store if applicable
    if (subscription.store === 'google' && subscription.purchaseToken) {
      const googlePlayService = getGooglePlayService();
      await googlePlayService.cancelSubscription(
        subscription.googlePlayProductId!,
        subscription.purchaseToken
      );
    }
    // Note: App Store doesn't support programmatic cancellation

    // Update subscription status
    subscription.status = 'pending_cancellation';
    subscription.autoRenewing = false;
    subscription.willCancelAt = subscription.expirationDate;
    subscription.canceledAt = new Date();
    await subscription.save();

    // Create event
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId,
      eventType: 'subscription_canceled',
      store: subscription.store,
      metadata: { canceledAt: subscription.canceledAt },
    });

    res.status(200).json({
      message: 'Subscription will be canceled at the end of the billing period',
      subscription: {
        id: subscription._id,
        status: subscription.status,
        willCancelAt: subscription.willCancelAt,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error canceling subscription:', error);
    res.status(500).json({ message: 'Error canceling subscription' });
  }
};

/**
 * @desc    Restore a canceled subscription
 * @route   POST /api/subscriptions/:id/restore
 * @access  Private
 */
export const restoreSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const subscription = await Subscription.findOne({ _id: id, userId });

    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    if (subscription.status !== 'pending_cancellation') {
      res.status(400).json({ message: 'Subscription is not pending cancellation' });
      return;
    }
    // Taking a cancellation back is free only while the paid time runs; a store subscription is resumed in its store.
    if (!canUndoCancellation(subscription, new Date())) {
      res.status(402).json({ message: 'The paid period has ended. Please subscribe again.', code: 'PAYMENT_REQUIRED' });
      return;
    }

    // Restore subscription
    subscription.status = 'active';
    subscription.autoRenewing = true;
    subscription.willCancelAt = undefined;
    subscription.canceledAt = undefined;
    await subscription.save();

    // Create event
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId,
      eventType: 'subscription_reactivated',
      store: subscription.store,
    });

    res.status(200).json({
      message: 'Subscription restored successfully',
      subscription: {
        id: subscription._id,
        status: subscription.status,
        autoRenewing: subscription.autoRenewing,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error restoring subscription:', error);
    res.status(500).json({ message: 'Error restoring subscription' });
  }
};

/**
 * @desc    User requests more listings via email to admin
 * @route   POST /api/subscriptions/request-more-listings
 * @access  Private
 */
export const requestMoreListings = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2_000) : '';

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const { sendListingRequestEmail } = await import('../../notifications');

    // Get current product to show price per listing
    const product = user.subscriptionPlan ?
      await Product.findOne({ productId: user.subscriptionPlan }) :
      null;
    const pricePerMonth = product?.price || 0;

    await sendListingRequestEmail({
      userEmail: user.email,
      userName: user.name,
      userRole: user.role,
      message,
      currentPlan: user.subscriptionPlan || 'Free',
      currentListingLimit: user.subscription?.listingsLimit || 0,
      pricePerMonth,
    });

    res.status(200).json({
      success: true,
      message: 'Your request has been sent to our team. We will review it shortly.'
    });
  } catch (error: any) {
    subscriptionLogger.error('Error requesting more listings:', error.message || error);
    subscriptionLogger.error('Stack:', error.stack);
    res.status(500).json({ message: 'Failed to send request' });
  }
};
