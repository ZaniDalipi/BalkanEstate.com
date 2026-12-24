import { cronLogger } from '../../../infrastructure/logging/logger';
import { emailService } from '../../notifications';
import Subscription from '../infrastructure/models/Subscription';

/**
 * Emails subscribers before their period ends: 7 days ahead when the plan
 * renews by itself, within 3 days when it runs out. Once per subscription.
 */
export const sendSubscriptionReminders = async (): Promise<void> => {
  cronLogger.info('📧 Sending subscription renewal reminders...');

  // Calculate date ranges
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // 7 days from now (for auto-renewing subscriptions - renewal notice)
  const sevenDaysStart = new Date();
  sevenDaysStart.setDate(sevenDaysStart.getDate() + 7);
  sevenDaysStart.setHours(0, 0, 0, 0);

  const sevenDaysEnd = new Date(sevenDaysStart);
  sevenDaysEnd.setHours(23, 59, 59, 999);

  // 3 days from now (for non-auto-renewing - expiry warning)
  const threeDaysFromNow = new Date();
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
  threeDaysFromNow.setHours(23, 59, 59, 999);

  let remindersSent = 0;

  // 1. Send "your subscription will renew" reminders for auto-renewing subscriptions (7 days before)
  const autoRenewingSubscriptions = await Subscription.find({
    status: 'active',
    autoRenewing: true,
    expirationDate: { $gte: sevenDaysStart, $lte: sevenDaysEnd },
    renewalReminderSent: { $ne: true }, // Don't send duplicate reminders
  }).populate('userId', 'name email');

  for (const sub of autoRenewingSubscriptions) {
    const user = sub.userId as any;
    if (!user?.email) continue;

    try {
      await emailService.sendAutoRenewalReminder(
        user.email,
        user.name || 'Customer',
        sub.expirationDate,
        sub.productId || 'subscription'
      );
      // Mark reminder as sent
      sub.renewalReminderSent = true;
      await sub.save();
      remindersSent++;
    } catch (emailError) {
      cronLogger.error(`Failed to send auto-renewal reminder to ${user.email}:`, emailError);
    }
  }

  // 2. Send "your subscription is expiring" reminders for non-auto-renewing subscriptions (3 days before)
  const expiringSubscriptions = await Subscription.find({
    status: 'active',
    autoRenewing: false,
    expirationDate: { $gte: today, $lte: threeDaysFromNow },
    expiryReminderSent: { $ne: true }, // Don't send duplicate reminders
  }).populate('userId', 'name email');

  for (const sub of expiringSubscriptions) {
    const user = sub.userId as any;
    if (!user?.email) continue;

    try {
      await emailService.sendSubscriptionRenewalReminder(
        user.email,
        user.name || 'Customer',
        sub.expirationDate,
        sub.productId || 'subscription'
      );
      // Mark reminder as sent
      sub.expiryReminderSent = true;
      await sub.save();
      remindersSent++;
    } catch (emailError) {
      cronLogger.error(`Failed to send expiry reminder to ${user.email}:`, emailError);
    }
  }

  cronLogger.info(`✅ Sent ${remindersSent} subscription reminders (auto-renewal: ${autoRenewingSubscriptions.length}, expiring: ${expiringSubscriptions.length})`);
};
