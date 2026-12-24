import mongoose from 'mongoose';
import { User } from '../../users/models';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { sendSubscriptionExpired, sendSubscriptionExpiringSoon, sendRenewalReminderEmail, createNotificationWithPush } from '../../notifications';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { FREE_TIER_LIMITS } from '../domain/subscriptionConstants';

/**
 * Check and update expired subscriptions
 * Should be run by a cron job daily
 * Includes retry logic for MongoDB transient transaction errors (WriteConflict)
 */
const GRACE_PERIOD_DAYS = 7;

const FRONTEND_BASE_URL = process.env.FRONTEND_URL || 'https://balkanestateai.com';

export async function updateExpiredSubscriptions(maxRetries = 3): Promise<number> {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const session = await mongoose.startSession();
    session.startTransaction();

    const expiredUsers: { userId: string; email: string; name: string; planName: string }[] = [];
    const gracePeriodUsers: { userId: string; email: string; name: string; planName: string; gracePeriodEndDate: Date }[] = [];

    try {
      const now = new Date();
      let updatedCount = 0;

      // Handle 'active' subscriptions: respect autoRenewing flag
      const activeExpired = await Subscription.find({
        status: 'active',
        expirationDate: { $lt: now },
      }).session(session);

      for (const subscription of activeExpired) {
        const user = await User.findById(subscription.userId).session(session);

        // Web subscriptions with auto-renewal ON → grace period instead of immediate expiry
        if (subscription.autoRenewing && subscription.store === 'web') {
          const gracePeriodEndDate = new Date(now);
          gracePeriodEndDate.setDate(gracePeriodEndDate.getDate() + GRACE_PERIOD_DAYS);

          subscription.status = 'grace';
          subscription.gracePeriodEndDate = gracePeriodEndDate;
          await subscription.save({ session });

          if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
            // Keep user's subscription active during grace period
            if (user.subscription) {
              user.subscription.status = 'grace';
              user.markModified('subscription');
            }
            user.subscriptionStatus = 'grace';
            await user.save({ session });

            gracePeriodUsers.push({
              userId: String(user._id),
              email: user.email,
              name: user.name || 'Customer',
              planName: user.subscriptionProductName || subscription.productId || 'subscription',
              gracePeriodEndDate,
            });
          }

          await SubscriptionEvent.create([{
            subscriptionId: subscription._id,
            userId: subscription.userId,
            eventType: 'subscription_grace_period_started',
            store: subscription.store,
            metadata: { gracePeriodEndDate, reason: 'auto_renewal_pending' },
          }], { session });

          updatedCount++;
        } else {
          // Auto-renewal OFF or non-web: expire immediately
          subscription.status = 'expired';
          await subscription.save({ session });

          if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
            expiredUsers.push({
              userId: String(user._id),
              email: user.email,
              name: user.name || 'Customer',
              planName: subscription.productId || 'subscription',
            });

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
            await user.save({ session });
          }

          await SubscriptionEvent.create([{
            subscriptionId: subscription._id,
            userId: subscription.userId,
            eventType: 'subscription_expired',
            store: subscription.store,
            metadata: { expiredAt: now },
          }], { session });

          updatedCount++;
        }
      }

      // Handle 'grace' subscriptions whose grace period has ended
      const graceExpired = await Subscription.find({
        status: 'grace',
        gracePeriodEndDate: { $lt: now },
      }).session(session);

      for (const subscription of graceExpired) {
        subscription.status = 'expired';
        await subscription.save({ session });

        const user = await User.findById(subscription.userId).session(session);
        if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
          expiredUsers.push({
            userId: String(user._id),
            email: user.email,
            name: user.name || 'Customer',
            planName: user.subscriptionProductName || subscription.productId || 'subscription',
          });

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
          await user.save({ session });
        }

        await SubscriptionEvent.create([{
          subscriptionId: subscription._id,
          userId: subscription.userId,
          eventType: 'subscription_expired',
          store: subscription.store,
          metadata: { expiredAt: now, reason: 'grace_period_ended' },
        }], { session });

        updatedCount++;
      }

      await session.commitTransaction();
      session.endSession();

      // Post-commit: send grace period renewal reminders
      for (const { email, name, planName, gracePeriodEndDate } of gracePeriodUsers) {
        try {
          await sendRenewalReminderEmail({
            email,
            userName: name,
            planName,
            gracePeriodEndDate,
            renewalUrl: `${FRONTEND_BASE_URL}/account?tab=subscription`,
          });
        } catch (emailError) {
          paymentLogger.error(`Failed to send renewal reminder email to ${email}:`, emailError);
        }
      }

      // Post-commit: send expiration notifications
      for (const { userId, email, name, planName } of expiredUsers) {
        try {
          await sendSubscriptionExpired(email, name, planName);
        } catch (emailError) {
          paymentLogger.error(`Failed to send subscription expired email to ${email}:`, emailError);
        }

        try {
          await createNotificationWithPush({
            userId,
            type: 'subscription_expiring',
            title: 'Subscription Expired',
            message: `Your ${planName} subscription has expired. Your account has been downgraded to the free plan.`,
            icon: 'alert-circle',
            priority: 'high',
            data: { actionUrl: '/account', actionLabel: 'Resubscribe' },
          });
        } catch (notifError) {
          paymentLogger.error(`Failed to create subscription expired notification for user ${userId}:`, notifError);
        }
      }

      return updatedCount;
    } catch (error: any) {
      await session.abortTransaction();
      session.endSession();
      lastError = error;

      const isTransientError =
        error.errorLabels?.includes('TransientTransactionError') ||
        error.code === 112;

      if (isTransientError && attempt < maxRetries) {
        const delay = Math.pow(2, attempt - 1) * 100;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      throw error;
    }
  }

  throw lastError;
}

/**
 * Find subscriptions expiring within the next 5 hours and send warning emails/notifications.
 * Marks each subscription so the warning is only sent once.
 */
export async function checkExpiringSoonSubscriptions(): Promise<number> {
  const now = new Date();
  const fiveHoursFromNow = new Date(now.getTime() + 5 * 60 * 60 * 1000);

  // Find active subscriptions expiring within 5 hours that haven't received the warning yet
  const expiringSoon = await Subscription.find({
    status: { $in: ['active', 'grace'] },
    expirationDate: { $gt: now, $lte: fiveHoursFromNow },
    expiryWarningSent: { $ne: true },
  });

  let notified = 0;
  for (const subscription of expiringSoon) {
    try {
      const user = await User.findById(subscription.userId).select('email name').lean();
      if (!user) continue;

      const planName = subscription.productId || 'Pro';

      // Send warning email (non-blocking)
      sendSubscriptionExpiringSoon(user.email, user.name || 'there', planName, subscription.expirationDate).catch(
        err => paymentLogger.error(`Failed to send expiry warning email to ${user.email}:`, err)
      );

      // Send in-app notification
      createNotificationWithPush({
        userId: String(subscription.userId),
        type: 'subscription_expiring',
        title: 'Subscription Expiring Soon',
        message: `Your ${planName} subscription expires in less than 5 hours. Renew now to keep your premium access.`,
        icon: 'clock',
        priority: 'high',
        data: {
          actionUrl: '/account',
          actionLabel: 'Renew Now',
        },
      }).catch(err =>
        paymentLogger.error(`Failed to send expiry warning notification for user ${String(subscription.userId)}:`, err)
      );

      // Mark warning as sent
      await Subscription.updateOne({ _id: subscription._id }, { $set: { expiryWarningSent: true } });
      notified++;
    } catch (err) {
      paymentLogger.error(`Error processing expiry warning for subscription ${String(subscription._id)}:`, err);
    }
  }

  return notified;
}
