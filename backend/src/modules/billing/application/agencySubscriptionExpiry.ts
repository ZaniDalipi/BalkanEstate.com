import { cronLogger } from '../../../infrastructure/logging/logger';
import { Agency } from '../../agencies/models';
import { User } from '../../users/models';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';

/** Expires agency plans past their end date, on the agency and its owner, and records each in the audit trail. */
export const expireAgencySubscriptions = async (): Promise<void> => {
  cronLogger.info('🏢 Checking and updating expired agency subscriptions...');
  const now = new Date();

  const expiredAgencies = await Agency.find({
    'subscription.status': { $in: ['active', 'trial'] },
    'subscription.expiresAt': { $lt: now },
  });

  let processed = 0;
  for (const agency of expiredAgencies) {
    agency.subscription.status = 'expired';
    agency.markModified('subscription');
    await agency.save();

    // Update owner user record
    const owner = await User.findById(agency.ownerId);
    if (owner) {
      owner.isSubscribed = false;
      owner.subscriptionStatus = 'expired';
      await owner.save();
    }

    // Audit trail
    try {
      await SubscriptionEvent.create({
        subscriptionId: agency._id,
        userId: agency.ownerId,
        eventType: 'subscription_expired',
        store: 'web',
        previousStatus: 'active',
        newStatus: 'expired',
        metadata: {
          agencyId: String(agency._id),
          agencyName: agency.name,
          expiredAt: now,
          autoExpired: true,
        },
      });
    } catch (eventErr) {
      cronLogger.error(`Failed to create event for agency ${agency._id}:`, eventErr);
    }

    processed++;
  }

  if (processed > 0) {
    cronLogger.info(`✅ Auto-expired ${processed} agency subscriptions`);
  }
};
