import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { User } from '../../users/models';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { PRO_TIER_LIMITS, ENTERPRISE_TIER_LIMITS, FREE_TIER_LIMITS } from '../domain/subscriptionConstants';
import { integer, objectId, optional, readFields, text } from '../../../shared/validation';
import { answerAppError } from '../../../shared/http/coded';

/**
 * @desc    Manually activate a user's subscription (admin override)
 * @route   POST /api/admin/subscriptions/activate
 * @access  Admin
 */
export const activateUserSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, planName, durationDays, reason } = readFields(req.body, {
      userId: objectId(), planName: text({ min: 1, max: 100 }), durationDays: integer({ min: 1, max: 3_660 }), reason: optional(text({ max: 1_000 })),
    });

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    // Update user
    const normalizedPlan = planName.toLowerCase().replace(/\s+/g, '_');
    user.isSubscribed = true;
    user.subscriptionStatus = 'active';
    user.subscriptionPlan = normalizedPlan;
    user.subscriptionProductName = planName;
    user.subscriptionSource = 'web';
    user.subscriptionExpiresAt = expiresAt;
    user.subscriptionStartedAt = new Date();

    // Sync embedded subscription object
    const isEnterprise = normalizedPlan.includes('enterprise') || normalizedPlan === 'agency_yearly';
    const isPro = normalizedPlan.includes('pro_') || normalizedPlan.includes('seller_pro_');
    const isYearly = normalizedPlan.includes('yearly');

    if (!user.subscription) {
      user.subscription = {} as any;
    }
    user.subscription.status = 'active';
    user.subscription.expiresAt = expiresAt;
    user.subscription.startDate = new Date();

    if (isEnterprise) {
      user.subscription.tier = 'agency_owner';
      user.subscription.listingsLimit = ENTERPRISE_TIER_LIMITS.LISTINGS;
    } else if (isPro) {
      user.subscription.tier = 'pro';
      user.subscription.listingsLimit = isYearly ? PRO_TIER_LIMITS.YEARLY.LISTINGS : PRO_TIER_LIMITS.MONTHLY.LISTINGS;
    }
    user.markModified('subscription');

    // Sync activeListingsLimit
    if (user.subscription.listingsLimit) {
      user.activeListingsLimit = user.subscription.listingsLimit;
    }

    // Sync activeRole and primaryRole
    const currentRole = user.role;
    if (currentRole && currentRole !== 'buyer') {
      if (user.activeRole !== currentRole) user.activeRole = currentRole as any;
      if (user.primaryRole !== currentRole) user.primaryRole = currentRole as any;
    }

    await user.save();

    // Create subscription record
    const subscription = await Subscription.create({
      userId,
      store: 'web',
      productId: planName.toLowerCase().replace(/\s+/g, '_'),
      startDate: new Date(),
      expirationDate: expiresAt,
      renewalDate: expiresAt,
      status: 'active',
      autoRenewing: false,
      price: 0,
      currency: 'EUR',
      purchaseToken: `admin_${userId}_${Date.now()}`,
      transactionId: `admin_txn_${userId}_${Date.now()}`,
    });

    // Update user with subscription ID
    user.activeSubscriptionId = subscription._id as mongoose.Types.ObjectId;
    await user.save();

    // Create event for audit trail
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId,
      eventType: 'subscription_purchased',
      store: 'web',
      metadata: {
        activatedByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason,
      },
    });

    adminLogger.info(`[Admin] Subscription activated for user ${user._id} - Plan: ${planName}, Duration: ${durationDays} days`);

    // Invalidate caches so subscription change reflects immediately
    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription activated for ${user.email}`,
      subscription: {
        planName,
        expiresAt,
        userId: user._id,
        email: user.email,
      },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    adminLogger.error('[Admin] Error activating subscription:', error);
    res.status(500).json({ message: 'Error activating subscription' });
  }
};

/**
 * @desc    Cancel a user's subscription (admin action)
 * @route   POST /api/admin/subscriptions/:id/cancel
 * @access  Admin
 */
export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { reason, immediate } = req.body;

    const subscription = await Subscription.findById(id);
    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    const user = await User.findById(subscription.userId);

    if (immediate) {
      // Immediate cancellation
      subscription.status = 'canceled';
      subscription.canceledAt = new Date();
      subscription.cancellationReason = reason || 'Admin cancellation';

      if (user) {
        user.isSubscribed = false;
        user.subscriptionStatus = 'canceled';
        await user.save();
      }
    } else {
      // Cancel at end of period
      subscription.status = 'pending_cancellation';
      subscription.autoRenewing = false;
      subscription.willCancelAt = subscription.expirationDate;
      subscription.cancellationReason = reason || 'Admin cancellation';

      if (user) {
        user.subscriptionStatus = 'canceled';
        await user.save();
      }
    }

    await subscription.save();

    // Create event
    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId: subscription.userId,
      eventType: 'subscription_canceled',
      store: subscription.store,
      metadata: {
        canceledByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason,
        immediate,
      },
    });

    adminLogger.info(`[Admin] Subscription ${id} canceled for user ${user?._id}`);

    // Invalidate caches so cancellation reflects immediately
    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: immediate ? 'Subscription canceled immediately' : 'Subscription will cancel at end of period',
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error canceling subscription:', error);
    res.status(500).json({ message: 'Error canceling subscription' });
  }
};

/**
 * @desc    Deactivate a user's subscription immediately (admin action)
 * @route   POST /api/admin/subscriptions/:id/deactivate
 * @access  Admin
 */
export const deactivateUserSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { reason } = req.body;

    if (reason && (typeof reason !== 'string' || reason.length > 500)) {
      res.status(400).json({ message: 'Reason must be a string with max 500 characters' });
      return;
    }

    const subscription = await Subscription.findById(id);
    if (!subscription) {
      res.status(404).json({ message: 'Subscription not found' });
      return;
    }

    if (subscription.status !== 'active' && subscription.status !== 'trial' && subscription.status !== 'grace') {
      res.status(400).json({ message: `Cannot deactivate subscription with status '${subscription.status}'` });
      return;
    }

    const previousStatus = subscription.status;
    subscription.status = 'canceled';
    subscription.canceledAt = new Date();
    subscription.autoRenewing = false;
    subscription.cancellationReason = reason || 'Admin deactivation';
    await subscription.save();

    const user = await User.findById(subscription.userId);
    if (user) {
      user.isSubscribed = false;
      user.subscriptionStatus = 'canceled';
      await user.save();
    }

    await SubscriptionEvent.create({
      subscriptionId: subscription._id,
      userId: subscription.userId,
      eventType: 'subscription_canceled',
      store: subscription.store,
      previousStatus,
      newStatus: 'canceled',
      metadata: {
        deactivatedByAdmin: true,
        adminUserId: (req as any).user?._id,
        reason: reason || 'Admin deactivation',
      },
    });

    adminLogger.info(`[Admin] Subscription ${id} deactivated for user ${user?._id} by admin ${(req as any).user?._id}`);

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription deactivated for ${user?.email || 'unknown user'}`,
    });
  } catch (error: unknown) {
    adminLogger.error('[Admin] Error deactivating subscription:', error);
    res.status(500).json({ message: 'Error deactivating subscription' });
  }
};

/**
 * @desc    Manage a user's subscription (activate/deactivate/update dates) from the admin User Manager
 * @route   PATCH /api/admin/subscriptions/manage/:userId
 * @access  Admin
 */
export const manageUserSubscription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;

    const { isSubscribed, subscriptionPlan, subscriptionStartedAt, subscriptionExpiresAt, reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Deactivate subscription
    if (isSubscribed === false) {
      // Cancel any active Subscription document
      if (user.activeSubscriptionId) {
        const sub = await Subscription.findById(user.activeSubscriptionId);
        if (sub && ['active', 'grace', 'trial'].includes(sub.status as string)) {
          sub.status = 'canceled';
          sub.canceledAt = new Date();
          sub.autoRenewing = false;
          sub.cancellationReason = reason || 'Admin deactivation via User Manager';
          await sub.save();
        }
      }

      const prevSubscriptionId = user.activeSubscriptionId;

      user.isSubscribed = false;
      user.subscriptionStatus = 'canceled';
      user.subscriptionPlan = undefined;
      user.subscriptionProductName = undefined;
      user.subscriptionSource = undefined;
      user.activeSubscriptionId = undefined;

      // Reset embedded subscription object
      if (user.subscription) {
        user.subscription.tier = 'free';
        user.subscription.status = 'canceled';
        user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS;
        user.subscription.expiresAt = undefined;
        user.markModified('subscription');
      }
      user.activeListingsLimit = FREE_TIER_LIMITS.LISTINGS;

      await user.save();

      await SubscriptionEvent.create({
        subscriptionId: prevSubscriptionId || userId,
        userId,
        eventType: 'subscription_canceled',
        store: 'web',
        metadata: {
          deactivatedByAdmin: true,
          adminUserId: (req as any).user?._id,
          reason: reason || 'Admin deactivation via User Manager',
        },
      });

      invalidateCache('/api/agents');
      invalidateCache('/api/properties');

      res.json({ success: true, message: `Subscription deactivated for ${user.email}` });
      return;
    }

    // Activate or update subscription
    const expiresAt = subscriptionExpiresAt ? new Date(subscriptionExpiresAt) : undefined;
    const startedAt = subscriptionStartedAt ? new Date(subscriptionStartedAt) : new Date();

    if (isSubscribed === true) {
      if (!subscriptionPlan || !expiresAt) {
        res.status(400).json({ message: 'subscriptionPlan and subscriptionExpiresAt are required for activation' });
        return;
      }

      user.isSubscribed = true;
      user.subscriptionStatus = 'active';
      user.subscriptionPlan = subscriptionPlan;
      user.subscriptionProductName = subscriptionPlan.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
      user.subscriptionSource = 'web';
      user.subscriptionExpiresAt = expiresAt;
      user.subscriptionStartedAt = startedAt;

      // Sync embedded subscription object
      const isEnterprise = subscriptionPlan.includes('enterprise') || subscriptionPlan === 'agency_yearly';
      const isPro = subscriptionPlan.includes('pro_') || subscriptionPlan.includes('seller_pro_');
      const isYearly = subscriptionPlan.includes('yearly');

      if (!user.subscription) {
        user.subscription = {} as any;
      }
      user.subscription.status = 'active';
      user.subscription.expiresAt = expiresAt;
      user.subscription.startDate = startedAt;

      if (isEnterprise) {
        user.subscription.tier = 'agency_owner';
        user.subscription.listingsLimit = ENTERPRISE_TIER_LIMITS.LISTINGS;
      } else if (isPro) {
        user.subscription.tier = 'pro';
        user.subscription.listingsLimit = isYearly ? PRO_TIER_LIMITS.YEARLY.LISTINGS : PRO_TIER_LIMITS.MONTHLY.LISTINGS;
      }
      user.markModified('subscription');

      // Sync activeListingsLimit
      if (user.subscription.listingsLimit) {
        user.activeListingsLimit = user.subscription.listingsLimit;
      }

      // Sync activeRole and primaryRole to match the user's actual role
      const currentRole = user.role;
      if (currentRole && currentRole !== 'buyer') {
        if (user.activeRole !== currentRole) user.activeRole = currentRole as any;
        if (user.primaryRole !== currentRole) user.primaryRole = currentRole as any;
      }

      // Create or update Subscription document
      let subscription = user.activeSubscriptionId
        ? await Subscription.findById(user.activeSubscriptionId)
        : null;

      if (subscription) {
        subscription.productId = subscriptionPlan;
        subscription.status = 'active';
        subscription.expirationDate = expiresAt;
        subscription.renewalDate = expiresAt;
        subscription.startDate = startedAt;
        subscription.autoRenewing = false;
        subscription.lastUpdated = new Date();
        await subscription.save();
      } else {
        subscription = await Subscription.create({
          userId,
          store: 'web',
          productId: subscriptionPlan,
          startDate: startedAt,
          expirationDate: expiresAt,
          renewalDate: expiresAt,
          status: 'active',
          autoRenewing: false,
          price: 0,
          currency: 'EUR',
          purchaseToken: `admin_${userId}_${Date.now()}`,
          transactionId: `admin_txn_${userId}_${Date.now()}`,
        });
        user.activeSubscriptionId = subscription._id as mongoose.Types.ObjectId;
      }

      await user.save();

      await SubscriptionEvent.create({
        subscriptionId: subscription._id,
        userId,
        eventType: 'subscription_purchased',
        store: 'web',
        metadata: {
          activatedByAdmin: true,
          adminUserId: (req as any).user?._id,
          reason: reason || 'Admin activation via User Manager',
          plan: subscriptionPlan,
          expiresAt,
          startedAt,
        },
      });

      invalidateCache('/api/agents');
      invalidateCache('/api/properties');

      res.json({
        success: true,
        message: `Subscription activated for ${user.email} — ${subscriptionPlan} until ${expiresAt.toLocaleDateString()}`,
      });
      return;
    }

    // Update dates only (isSubscribed not explicitly set)
    if (subscriptionPlan) {
      user.subscriptionPlan = subscriptionPlan;
      user.subscriptionProductName = subscriptionPlan.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
    }
    if (expiresAt) user.subscriptionExpiresAt = expiresAt;
    if (subscriptionStartedAt) user.subscriptionStartedAt = startedAt;
    await user.save();

    // Also update the Subscription document if it exists
    if (user.activeSubscriptionId) {
      const sub = await Subscription.findById(user.activeSubscriptionId);
      if (sub) {
        if (subscriptionPlan) sub.productId = subscriptionPlan;
        if (expiresAt) {
          sub.expirationDate = expiresAt;
          sub.renewalDate = expiresAt;
        }
        if (subscriptionStartedAt) sub.startDate = startedAt;
        sub.lastUpdated = new Date();
        await sub.save();
      }
    }

    invalidateCache('/api/agents');
    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: `Subscription updated for ${user.email}`,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error managing user subscription:', error);
    res.status(500).json({ message: 'Error managing subscription' });
  }
};
