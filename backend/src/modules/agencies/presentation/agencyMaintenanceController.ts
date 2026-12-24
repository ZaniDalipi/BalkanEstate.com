import { Request, Response } from 'express';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import Agent from '../infrastructure/models/Agent';
import { Subscription, Product } from '../../billing/models';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { calcAgencyScoreBreakdown } from '../domain/scoringUtils';

// @desc    Migrate existing agency agents to have proper Subscription documents
// @route   POST /api/agencies/migrate-agent-subscriptions
// @access  Private (Admin only - should be called once)
export const migrateAgentSubscriptions = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    agencyLogger.info('🔄 Starting agency agent subscription migration...');

    // Find all agencies with agents
    const agencies = await Agency.find({ agents: { $exists: true, $ne: [] } })
      .populate('agents', '_id email name subscription agency agencyId agencyName');

    let totalUpdated = 0;
    let totalCreated = 0;
    const results: any[] = [];

    // Get agent listings limit from DB product (configurable in admin)
    const agentProduct = await Product.findOne({ productId: 'agency_agent_yearly' }).lean();
    const agentListingsLimit = agentProduct?.listingsLimit ?? 30;

    for (const agency of agencies) {
      const agencyExpiresAt = agency.subscription?.expiresAt ||
                             new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

      for (const agentRef of agency.agents) {
        const agent = agentRef as any;
        if (!agent || !agent._id) continue;

        // Get fresh user data
        const user = await User.findById(agent._id);
        if (!user) continue;

        let userUpdated = false;
        let subscriptionCreated = false;

        // Update user's subscription if needed
        if (!user.subscription || user.subscription.tier === 'free') {
          const migrationNextReset = new Date();
          migrationNextReset.setDate(migrationNextReset.getDate() + 30);
          migrationNextReset.setHours(0, 0, 0, 0);
          user.subscription = {
            tier: 'agency_agent',
            status: 'active',
            listingsLimit: agentListingsLimit,
            activeListingsCount: user.subscription?.activeListingsCount || 0,
            privateSellerCount: user.subscription?.privateSellerCount || 0,
            agentCount: user.subscription?.agentCount || 0,
            monthlyListingsCreated: 0,
            listingsMonthResetDate: migrationNextReset,
            promotionCoupons: { monthly: 0, available: 0, used: 0, rollover: 0, lastRefresh: new Date() },
            savedSearchesLimit: -1,
            totalPaid: user.subscription?.totalPaid || 0,
            expiresAt: agencyExpiresAt,
          };
          userUpdated = true;
        } else if (user.subscription.tier !== 'agency_agent' && user.subscription.tier !== 'agency_owner') {
          // User has a subscription but not agency_agent - update tier
          user.subscription.tier = 'agency_agent';
          user.subscription.listingsLimit = agentListingsLimit;
          user.subscription.expiresAt = agencyExpiresAt;
          userUpdated = true;
        }

        // Update agency fields if needed
        if (!user.agencyId || String(user.agencyId) !== String(agency._id)) {
          user.agencyId = agency._id as any;
          userUpdated = true;
        }
        if (!user.agencyName || user.agencyName === 'Independent Agent') {
          user.agencyName = agency.name;
          userUpdated = true;
        }

        // Update agency object
        if (!user.agency) {
          user.agency = { role: 'agent' };
          userUpdated = true;
        }
        if (!user.agency.agencyId) {
          user.agency.agencyId = agency._id as any;
          user.agency.role = 'agent';
          userUpdated = true;
        }

        if (userUpdated) {
          await user.save();
          totalUpdated++;
        }

        // Check/create Subscription document
        const migrationToken = user.agency?.couponCode
          ? `${user.agency.couponCode}_${user._id}`
          : `agency_coupon_${user._id}`;

        try {
          const existingSubscription = await Subscription.findOne({ userId: user._id });

          if (!existingSubscription) {
            await Subscription.create({
              userId: user._id,
              productId: 'agency_agent_yearly',
              store: 'agency_coupon',
              purchaseToken: migrationToken,
              transactionId: migrationToken,
              status: 'active',
              startDate: user.agency?.joinedAt || new Date(),
              renewalDate: agencyExpiresAt,
              expirationDate: agencyExpiresAt,
              autoRenewing: true,
              price: 0,
              currency: 'EUR',
              isAcknowledged: true,
            });
            subscriptionCreated = true;
            totalCreated++;
          } else if (existingSubscription.productId !== 'agency_agent_yearly') {
            existingSubscription.productId = 'agency_agent_yearly';
            existingSubscription.store = 'agency_coupon';
            existingSubscription.purchaseToken = migrationToken;
            existingSubscription.transactionId = migrationToken;
            existingSubscription.status = 'active';
            existingSubscription.expirationDate = agencyExpiresAt;
            existingSubscription.renewalDate = agencyExpiresAt;
            existingSubscription.price = 0;
            existingSubscription.autoRenewing = true;
            existingSubscription.expiryReminderSent = false;
            await existingSubscription.save();
            totalUpdated++;
          }
        } catch (subError: any) {
          if (subError.code === 11000) {
            agencyLogger.warn(`Migration: duplicate subscription key for user ${user._id}, using upsert`);
            await Subscription.findOneAndUpdate(
              { userId: user._id },
              {
                $set: {
                  productId: 'agency_agent_yearly',
                  store: 'agency_coupon',
                  purchaseToken: migrationToken,
                  transactionId: migrationToken,
                  status: 'active',
                  expirationDate: agencyExpiresAt,
                  renewalDate: agencyExpiresAt,
                  price: 0,
                  autoRenewing: true,
                  expiryReminderSent: false,
                },
              },
              { upsert: true }
            );
            totalUpdated++;
          } else {
            agencyLogger.error(`Migration: subscription error for user ${user._id}:`, subError);
          }
        }

        // Update Agent record if exists
        const agentRecord = await Agent.findOne({ userId: user._id });
        if (agentRecord) {
          if (!agentRecord.agencyId || agentRecord.agencyName === 'Independent Agent') {
            agentRecord.agencyId = agency._id as any;
            agentRecord.agencyName = agency.name;
            await agentRecord.save();
          }
        }

        results.push({
          userId: String(user._id),
          agency: agency.name,
          userUpdated,
          subscriptionCreated,
        });
      }
    }

    agencyLogger.info(`✅ Migration complete: ${totalUpdated} users updated, ${totalCreated} subscriptions created`);

    res.status(200).json({
      message: 'Migration completed successfully',
      summary: {
        usersUpdated: totalUpdated,
        subscriptionsCreated: totalCreated,
        totalAgents: results.length,
      },
      details: results,
    });
  } catch (error: any) {
    agencyLogger.error('Migration error:', error);
    res.status(500).json({
      message: 'Migration failed',
    });
  }
};

// @desc    Recompute and persist scores for all agencies (admin backfill)
// @route   POST /api/agencies/admin/recompute-scores
// @access  Private (admin only — validate req.user.role)
export const recomputeAgencyScores = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || !['admin', 'super_admin'].includes((req.user as IUser).role)) {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    const agencies = await Agency.find({});
    const bulkOps = agencies.map((agency) => {
      const b = calcAgencyScoreBreakdown(agency);
      return {
        updateOne: {
          filter: { _id: agency._id },
          update: { $set: { score: b.total, scoreBreakdown: { listings: b.listings, team: b.team, experience: b.experience, featured: b.featured } } },
        },
      };
    });
    let updated = 0;
    if (bulkOps.length > 0) {
      const result = await Agency.bulkWrite(bulkOps);
      updated = result.modifiedCount;
    }
    res.json({ message: `Recomputed scores for ${updated} agencies` });
  } catch (error: any) {
    agencyLogger.error('Recompute agency scores error:', error);
    res.status(500).json({ message: 'Error recomputing scores' });
  }
};
