import { expireUnpaidOrders } from '../../billing';
import { endFeaturedPeriods } from './featuredAgency';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { Agency } from '../../agencies/models';
import { User } from '../../users/models';
import { emailService } from '../../notifications';
import { AgencyFeaturedSubscription, PromotionCoupon } from '../../billing/models';
import { generateSecureRandomString } from '../../../shared/utils/secureRandom';

/** Emails agencies whose featured placement ends within a day, with a one-use renewal coupon. */
export const remindExpiringFeaturedSubscriptions = async (): Promise<void> => {
  cronLogger.info('🔍 Checking expiring subscriptions...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(23, 59, 59, 999);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiring = await AgencyFeaturedSubscription.find({
    status: { $in: ['active', 'trial'] },
    currentPeriodEnd: { $gte: today, $lte: tomorrow },
  });

  for (const sub of expiring) {
    const agency = await Agency.findById(sub.agencyId);
    const user = await User.findById(sub.userId);
    if (!agency || !user?.email) continue;

    const couponCode = `RENEW20-${generateSecureRandomString(10)}`;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 7);

    await new PromotionCoupon({
      code: couponCode,
      description: '20% renewal discount for ' + agency.name,
      discountType: 'percentage',
      discountValue: 20,
      validFrom: new Date(),
      validUntil: expiryDate,
      status: 'active',
      maxUsesPerUser: 1,
      maxTotalUses: 1,
      applicableTiers: ['featured'],
      isPublic: false,
      generatedForUserId: user._id,
    }).save();

    await emailService.sendExpiryReminder(user.email, agency.name, sub.currentPeriodEnd, couponCode, 20);
    cronLogger.info('✅ Sent reminder to', agency.name);
  }
};

/** Ends featured placements whose paid period is over, and closes payment orders nobody paid. */
export const expireFeaturedSubscriptions = async (): Promise<void> => {
  const ended = await endFeaturedPeriods();
  if (ended > 0) cronLogger.info(`✅ Ended ${ended} featured subscription(s)`);
  const unpaid = await expireUnpaidOrders();
  if (unpaid > 0) cronLogger.info(`Closed ${unpaid} unpaid order(s)`);
};
