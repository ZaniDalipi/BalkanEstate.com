import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { expireAgencySubscriptions } from './agencySubscriptionExpiry';
import { expireFeaturedSubscriptions, remindExpiringFeaturedSubscriptions } from './featuredSubscriptionExpiry';
import { processMonthlyCouponRefresh } from './monthlyCouponService';
import { sendSubscriptionReminders } from './subscriptionReminders';
import { updateExpiredSubscriptions } from './subscriptionPaymentService';

export const billingJobs: ScheduledJob[] = [
  {
    name: 'expiring subscriptions check',
    schedule: '0 10 * * *',
    requiresDatabase: true,
    run: remindExpiringFeaturedSubscriptions,
  },
  {
    name: 'expired subscriptions update',
    schedule: '0 * * * *',
    requiresDatabase: true,
    run: expireFeaturedSubscriptions,
  },
  {
    name: 'user subscription expiry',
    schedule: '0 */6 * * *',
    requiresDatabase: true,
    run: async () => {
      cronLogger.info('🔄 Checking and updating expired user subscriptions...');
      const count = await updateExpiredSubscriptions();
      cronLogger.info(`✅ Processed ${count} expired user subscriptions`);
    },
  },
  // Offset by 3 hours from the user subscription check.
  {
    name: 'agency subscription expiry',
    schedule: '0 3,9,15,21 * * *',
    requiresDatabase: true,
    run: expireAgencySubscriptions,
  },
  {
    name: 'subscription renewal reminders',
    schedule: '0 9 * * *',
    run: sendSubscriptionReminders,
  },
  // 1st of the month: new promotion coupons for Pro and Enterprise users.
  {
    name: 'monthly coupon refresh',
    schedule: '0 9 1 * *',
    run: async () => {
      cronLogger.info('🎟️ Starting monthly promotion coupon refresh...');
      const result = await processMonthlyCouponRefresh();
      cronLogger.info(`✅ Monthly coupon refresh completed:`);
      cronLogger.info(`   - Pro users refreshed: ${result.usersRefreshed}`);
      cronLogger.info(`   - Agencies refreshed: ${result.agenciesRefreshed}`);
      cronLogger.info(`   - Emails sent: ${result.emailsSent}`);
      if (result.errors.length > 0) {
        cronLogger.warn(`⚠️ ${result.errors.length} errors occurred during refresh`);
      }
    },
  },
];
