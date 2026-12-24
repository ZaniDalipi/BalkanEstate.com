import { Request, Response } from 'express';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import { User } from '../../users/models';
import { subscriptionLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

/**
 * @desc    Get user's active subscriptions
 * @route   GET /api/subscriptions
 * @access  Private
 */
export const getUserSubscriptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const subscriptions = await Subscription.find({ userId }).sort({ createdAt: -1 });

    res.status(200).json({
      subscriptions: subscriptions.map((sub) => ({
        id: sub._id,
        productId: sub.productId,
        store: sub.store,
        status: sub.status,
        startDate: sub.startDate,
        expirationDate: sub.expirationDate,
        autoRenewing: sub.autoRenewing,
        price: sub.price,
        currency: sub.currency,
        isActive: sub.isActive(),
        isPremium: sub.isPremium(),
      })),
    });
  } catch (error: any) {
    subscriptionLogger.error('Error getting subscriptions:', error);
    res.status(500).json({ message: 'Error getting subscriptions' });
  }
};

/**
 * @desc    Get user's current active subscription
 * @route   GET /api/subscriptions/current
 * @access  Private
 */
export const getCurrentSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    // Handle both ObjectId and string userId formats for compatibility
    const userIdVariants = [userId, String(userId)];

    // Find the most recent active/valid subscription for this user
    // Include pending_cancellation and canceled that haven't expired yet
    let subscription = await Subscription.findOne({
      userId: { $in: userIdVariants },
      status: { $in: ['active', 'trial', 'grace'] },
      expirationDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    // If no active subscription, check for pending_cancellation or canceled that hasn't expired
    if (!subscription) {
      subscription = await Subscription.findOne({
        userId: { $in: userIdVariants },
        status: { $in: ['pending_cancellation', 'canceled'] },
        expirationDate: { $gt: new Date() },
      }).sort({ createdAt: -1 });
    }

    // Safety net: if an agency_coupon subscription doc is still active but the user
    // is no longer part of an agency, auto-cancel the orphaned doc so the UI
    // immediately reflects the free tier (prevents stale "Agency Pro" display).
    if (subscription && subscription.store === 'agency_coupon') {
      const subUser = await User.findById(userId).select('agencyId subscription').lean();
      if (!subUser?.agencyId) {
        // User left/was removed from agency but the Subscription doc wasn't cleaned up
        subscription.status = 'canceled' as any;
        subscription.canceledAt = new Date();
        subscription.expirationDate = new Date();
        subscription.cancellationReason = 'Agent no longer part of agency (auto-cleanup)';
        await subscription.save();
        subscriptionLogger.info(`Auto-canceled orphaned agency_coupon subscription ${subscription._id} for user ${userId} (no agencyId)`);
        subscription = null;
      }
    }

    if (!subscription) {
      // No Subscription document found - check user's subscription field (database is source of truth)
      const user = await User.findById(userId);

      // Check for agency agent subscription (tier set in database via coupon redemption or getMe sync)
      // Also verify user still belongs to an agency — if agencyId is cleared, they left/were removed
      if (user?.subscription?.tier === 'agency_agent' && user.subscription.status === 'active' && user.agencyId) {
        const expiresAt = user.subscription.expiresAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

        res.status(200).json({
          subscription: {
            _id: `agency_agent_${userId}`,
            userId: userId,
            store: 'agency_coupon',
            productId: 'agency_agent_yearly',
            startDate: user.agency?.joinedAt || user.createdAt,
            renewalDate: expiresAt,
            expirationDate: expiresAt,
            status: 'active',
            autoRenewing: false,
            price: 0,
            currency: 'EUR',
            isAcknowledged: true,
            createdAt: user.agency?.joinedAt || user.createdAt,
            updatedAt: user.updatedAt,
            isAgencyAgent: true,
            agencyId: user.agencyId,
            agencyName: user.agencyName,
            listingsLimit: user.subscription.listingsLimit || 30,
            listingsCreatedThisMonth: user.subscription.listingsCreatedThisMonth || 0,
            monthResetDate: user.subscription.monthResetDate,
          },
        });
        return;
      }

      // Check for legacy proSubscription (database is source of truth)
      if (user?.proSubscription?.isActive && user.proSubscription.expiresAt && new Date(user.proSubscription.expiresAt) > new Date()) {
        res.status(200).json({
          subscription: {
            _id: `user_${userId}`,
            userId: userId,
            store: user.subscriptionSource || 'web',
            productId: user.subscriptionPlan || user.proSubscription.plan || 'pro_monthly',
            startDate: user.proSubscription.startedAt || user.subscriptionStartedAt,
            renewalDate: user.proSubscription.expiresAt,
            expirationDate: user.proSubscription.expiresAt,
            status: 'active',
            autoRenewing: false,
            price: 0,
            currency: 'EUR',
            isAcknowledged: true,
            createdAt: user.proSubscription.startedAt || user.createdAt,
            updatedAt: user.updatedAt,
          },
        });
        return;
      }

      // No active subscription in database
      res.status(200).json({ subscription: null });
      return;
    }

    res.status(200).json({
      subscription: {
        _id: subscription._id,
        userId: subscription.userId,
        store: subscription.store,
        productId: subscription.productId,
        // SECURITY: purchaseToken and transactionId are internal store identifiers - not exposed to client
        startDate: subscription.startDate,
        renewalDate: subscription.renewalDate,
        expirationDate: subscription.expirationDate,
        status: subscription.status,
        autoRenewing: subscription.autoRenewing,
        price: subscription.price,
        currency: subscription.currency,
        isAcknowledged: subscription.isAcknowledged,
        willCancelAt: subscription.willCancelAt,
        canceledAt: subscription.canceledAt,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error getting current subscription:', error);
    res.status(500).json({ message: 'Error getting current subscription' });
  }
};

/**
 * @desc    Get a single subscription by ID
 * @route   GET /api/subscriptions/:id
 * @access  Private
 */
export const getSubscriptionById = async (req: Request, res: Response): Promise<void> => {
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

    res.status(200).json({
      subscription: {
        id: subscription._id,
        productId: subscription.productId,
        store: subscription.store,
        status: subscription.status,
        startDate: subscription.startDate,
        expirationDate: subscription.expirationDate,
        renewalDate: subscription.renewalDate,
        autoRenewing: subscription.autoRenewing,
        price: subscription.price,
        currency: subscription.currency,
        isActive: subscription.isActive(),
        isPremium: subscription.isPremium(),
        isInGracePeriod: subscription.isInGracePeriod(),
        canceledAt: subscription.canceledAt,
        refundedAt: subscription.refundedAt,
      },
    });
  } catch (error: any) {
    subscriptionLogger.error('Error getting subscription:', error);
    res.status(500).json({ message: 'Error getting subscription' });
  }
};

/**
 * @desc    Get subscription events/history
 * @route   GET /api/subscriptions/:id/events
 * @access  Private
 */
export const getSubscriptionEvents = async (req: Request, res: Response): Promise<void> => {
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

    const events = await SubscriptionEvent.find({ subscriptionId: id }).sort({
      createdAt: -1,
    });

    res.status(200).json({
      events: events.map((event) => ({
        id: event._id,
        eventType: event.eventType,
        store: event.store,
        createdAt: event.createdAt,
        metadata: event.metadata,
      })),
    });
  } catch (error: any) {
    subscriptionLogger.error('Error getting subscription events:', error);
    res.status(500).json({ message: 'Error getting subscription events' });
  }
};

/**
 * @desc    Get payment records for a subscription
 * @route   GET /api/subscriptions/:id/payments
 * @access  Private
 */
export const getSubscriptionPayments = async (req: Request, res: Response): Promise<void> => {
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

    const payments = await PaymentRecord.find({ subscriptionId: id }).sort({
      transactionDate: -1,
    });

    res.status(200).json({
      payments: payments.map((payment) => ({
        id: payment._id,
        transactionType: payment.transactionType,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        transactionDate: payment.transactionDate,
      })),
    });
  } catch (error: any) {
    subscriptionLogger.error('Error getting subscription payments:', error);
    res.status(500).json({ message: 'Error getting subscription payments' });
  }
};

/**
 * @desc    Returns subscription expiry status for the current user.
 *          Used by the frontend to decide whether to show expiry warning/expired modals.
 * @route   GET /api/subscriptions/expiry-check
 * @access  Private
 */
export const getExpiryCheck = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const now = new Date();
    const fiveHoursFromNow = new Date(now.getTime() + 5 * 60 * 60 * 1000);

    // Find the most recent non-free subscription (active or recently expired)
    const subscription = await Subscription.findOne({
      userId,
      status: { $in: ['active', 'grace', 'trial', 'pending_cancellation', 'expired'] },
    }).sort({ expirationDate: -1 });

    if (!subscription) {
      res.status(200).json({ hasSubscription: false });
      return;
    }

    const expirationDate = subscription.expirationDate;
    const isExpired = expirationDate <= now;
    const isExpiringSoon = !isExpired && expirationDate <= fiveHoursFromNow;
    const msUntilExpiry = expirationDate.getTime() - now.getTime();
    const hoursUntilExpiry = Math.max(0, msUntilExpiry / (1000 * 60 * 60));

    res.status(200).json({
      hasSubscription: true,
      isExpired,
      isExpiringSoon,
      hoursUntilExpiry: Math.round(hoursUntilExpiry * 10) / 10,
      expirationDate: expirationDate.toISOString(),
      productId: subscription.productId,
      status: subscription.status,
    });
  } catch (error: any) {
    subscriptionLogger.error('Error checking subscription expiry:', error);
    res.status(500).json({ message: 'Error checking subscription expiry' });
  }
};
