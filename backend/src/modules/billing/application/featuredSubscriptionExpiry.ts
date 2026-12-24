import { cronLogger } from '../../../infrastructure/logging/logger';
import { Agency } from '../../agencies/models';
import { User } from '../../users/models';
import { emailService } from '../../notifications';
import AgencyFeaturedSubscription from '../infrastructure/models/AgencyFeaturedSubscription';
import PromotionCoupon from '../infrastructure/models/PromotionCoupon';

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

    const couponCode = 'RENEW20-' + agency.slug.toUpperCase().substring(0, 10) + '-' + Date.now().toString().substring(8);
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
    }).save();

    await emailService.sendExpiryReminder(user.email, agency.name, sub.currentPeriodEnd, couponCode, 20);
    cronLogger.info('✅ Sent reminder to', agency.name);
  }
};

/** Ends featured placements whose paid period is over and takes the agency off the featured list. */
export const expireFeaturedSubscriptions = async (): Promise<void> => {
  const now = new Date();
  const expired = await AgencyFeaturedSubscription.find({
    status: { $in: ['active', 'trial'] },
    currentPeriodEnd: { $lt: now },
  });

  for (const sub of expired) {
    sub.status = 'expired';
    await sub.save();

    const agency = await Agency.findById(sub.agencyId);
    if (agency?.isFeatured) {
      agency.isFeatured = false;
      agency.featuredEndDate = now;
      await agency.save();
    }
  }
  cronLogger.info('✅ Updated', expired.length, 'expired subscriptions');
};
