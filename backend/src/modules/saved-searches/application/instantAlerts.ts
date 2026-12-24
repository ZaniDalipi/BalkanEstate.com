import { Property, IProperty } from '../../properties/models';
import SavedSearch from '../infrastructure/models/SavedSearch';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { hasSeen } from '../domain/seenListings';
import { matchesFor } from './matchSavedSearch';
import { Favorite, SavedAgent, AgencyFavorite } from '../../saved-items/models';
import PropertyAlert from '../infrastructure/models/PropertyAlert';
import { Notification } from '../../notifications/models';
import { Agent } from '../../agencies/models';
import { User } from '../../users/models';
import { sendPropertyAlert, sendPriceDropAlert, sendSavedSearchPriceDropAlert, sendPushToUser } from '../../notifications';
import { ALERT_ELIGIBLE_STATUSES, ALERT_ELIGIBLE_TIERS, sendNewListingPush, sendPriceChangePush } from './alertDelivery';

/**
 * Notify users who saved the agent or agency that posted a new listing.
 * Called from processInstantAlertsForProperty.
 */
async function processAgentAgencyFollowerAlerts(property: IProperty): Promise<void> {
  const propertyTitle = property.title || `${property.address}, ${property.city}`;
  const propertyUrl = `/property/${property._id}`;
  const notified = new Set<string>(); // prevent double-notify if user follows both agent and agency

  // ── Agent followers ──────────────────────────────────────────────────────────
  try {
    // Find the Agent document via the User who created this listing (matched by email)
    const creatorUser = await User.findOne({ email: property.createdByEmail }).select('_id').lean();
    if (creatorUser) {
      const agent = await Agent.findOne({ userId: creatorUser._id }).select('_id').lean();
      if (agent) {
        const agentFollowers = await SavedAgent.find({ agentId: agent._id })
          .populate('userId', 'email name subscription')
          .lean();

        for (const follow of agentFollowers) {
          const follower = follow.userId as any;
          if (!follower || notified.has(String(follower._id))) continue;

          try {
            const notification = await Notification.create({
              userId: follower._id,
              type: 'new_listing',
              title: 'New listing from a saved agent',
              message: `${property.createdByName || 'An agent you follow'} posted: ${propertyTitle}`,
              priority: 'normal',
              data: { actionUrl: propertyUrl, propertyId: String(property._id) },
            });
            sendPushToUser(String(follower._id), notification).catch(() => {});
            notified.add(String(follower._id));
          } catch (err) {
            cronLogger.error(`Failed to notify agent follower ${follower._id}:`, err);
          }
        }

        cronLogger.info(`   👤 Agent follower alerts sent: ${notified.size}`);
      }
    }
  } catch (err) {
    cronLogger.error('Error processing agent follower alerts:', err);
  }

  // ── Agency followers ─────────────────────────────────────────────────────────
  if (!property.createdByAgencyId) return;

  try {
    const agencyFollowers = await AgencyFavorite.find({ agencyId: property.createdByAgencyId })
      .populate('userId', 'email name subscription')
      .lean();

    let agencyCount = 0;
    for (const follow of agencyFollowers) {
      const follower = follow.userId as any;
      if (!follower || notified.has(String(follower._id))) continue;

      try {
        const notification = await Notification.create({
          userId: follower._id,
          type: 'new_listing',
          title: 'New listing from a saved agency',
          message: `${property.createdByAgencyName || 'An agency you follow'} posted: ${propertyTitle}`,
          priority: 'normal',
          data: {
            actionUrl: propertyUrl,
            propertyId: String(property._id),
            agencyId: String(property.createdByAgencyId),
          },
        });
        sendPushToUser(String(follower._id), notification).catch(() => {});
        notified.add(String(follower._id));
        agencyCount++;
      } catch (err) {
        cronLogger.error(`Failed to notify agency follower ${follower._id}:`, err);
      }
    }

    cronLogger.info(`   🏢 Agency follower alerts sent: ${agencyCount}`);
  } catch (err) {
    cronLogger.error('Error processing agency follower alerts:', err);
  }
}

/**
 * Process instant alerts for a single newly created/activated property
 * Called immediately when a property is created or activated
 * This provides truly instant notifications instead of waiting for the 15-minute cron
 */
export async function processInstantAlertsForProperty(propertyId: string): Promise<void> {
  cronLogger.info(`🔔 Processing instant alerts for property ${propertyId}...`);

  try {
    // Get the property
    const property = await Property.findById(propertyId);
    if (!property) {
      cronLogger.info(`   ❌ Property ${propertyId} not found`);
      return;
    }

    // Only process active properties
    if (property.status !== 'active') {
      cronLogger.info(`   ⏸️ Property ${propertyId} is not active (status: ${property.status})`);
      return;
    }

    cronLogger.info(`   📍 Property: ${property.title || property.address}, ${property.city} (lat: ${property.lat}, lng: ${property.lng})`);

    // Get all saved searches with instant alerts enabled
    // Note: alertsEnabled defaults to true in schema, but older records may not have it
    // So we check for alertsEnabled !== false (true or undefined)
    const savedSearches = await SavedSearch.find({
      alertsEnabled: { $ne: false },
      $or: [
        { alertFrequency: 'instant' },
        { alertFrequency: { $exists: false } }, // Default to instant for records without alertFrequency
      ],
    }).populate('userId', 'email name subscription');

    cronLogger.info(`   📋 Found ${savedSearches.length} saved searches with instant alerts enabled`);

    if (savedSearches.length === 0) {
      cronLogger.info('   ℹ️ No saved searches with instant alerts enabled');
      return;
    }

    // Log all saved searches for debugging
    savedSearches.forEach((search, i) => {
      const user = search.userId as any;
      cronLogger.info(`   [${i + 1}] Search "${search.name}" by ${user?.email || 'unknown'} - subscription: ${user?.subscription?.tier || 'none'} (${user?.subscription?.status || 'none'})`);
    });

    // Filter: allow all registered users (no subscription = free tier, still eligible)
    const eligibleSearches = savedSearches.filter(search => {
      const user = search.userId as any;
      if (!user) {
        cronLogger.info(`   ❌ Search "${search.name}" - no user`);
        return false;
      }

      // No subscription object = free tier, still eligible
      if (!user.subscription) {
        cronLogger.info(`   ✓ Search "${search.name}" - user ${user.email} (no subscription, treated as free)`);
        return true;
      }

      const { tier, status } = user.subscription;
      const isEligibleTier = ALERT_ELIGIBLE_TIERS.includes(tier);
      const isActiveStatus = ALERT_ELIGIBLE_STATUSES.includes(status);

      if (!isEligibleTier || !isActiveStatus) {
        cronLogger.info(`   ❌ Search "${search.name}" - user ${user.email} not eligible (tier: ${tier}, status: ${status})`);
        return false;
      }

      cronLogger.info(`   ✓ Search "${search.name}" - user ${user.email} eligible (tier: ${tier})`);
      return true;
    });

    cronLogger.info(`   👥 ${eligibleSearches.length} eligible saved searches`);

    if (eligibleSearches.length === 0) {
      cronLogger.info('   ℹ️ No users with eligible subscriptions');
      return;
    }

    let alertsSent = 0;
    const matches = await matchesFor(eligibleSearches, [property._id]);

    // Process each saved search
    for (const search of eligibleSearches) {
      const user = search.userId as any;
      if (!user || !user.email) continue;

      // Skip if already seen
      if (hasSeen(search.seenPropertyIds, String(property._id))) {
        cronLogger.info(`   ⏭️ Search "${search.name}" - property already seen`);
        continue;
      }

      if (!matches.get(search)?.size) {
        cronLogger.info(`   ⏭️ Search "${search.name}" - property doesn't match`);
        continue;
      }

      // Property matches this saved search!
      cronLogger.info(`   ✅ Property matches saved search "${search.name}" for user ${user.email}`);

      // Create alert record
      await PropertyAlert.create({
        userId: user._id,
        propertyId: property._id,
        alertType: 'new_listing',
        savedSearchId: search._id,
        emailSent: false,
      });

      // Update seen property IDs
      await SavedSearch.updateOne(
        { _id: search._id },
        {
          $addToSet: { seenPropertyIds: String(property._id) },
          $set: { lastAlertSentAt: new Date() },
        }
      );

      // Send email notification immediately
      try {
        cronLogger.info(`   📧 Sending email to ${user.email}...`);
        await sendPropertyAlert({
          recipientEmail: user.email,
          recipientName: user.name || 'User',
          searchName: search.name,
          property: {
            id: String(property._id),
            title: property.title || `${property.address}, ${property.city}`,
            address: property.address,
            city: property.city,
            price: property.price,
            beds: property.beds ?? 0,
            baths: property.baths ?? 0,
            sqft: property.sqft,
            imageUrl: property.imageUrl,
          },
        });

        // Mark alert as sent
        await PropertyAlert.updateOne(
          { userId: user._id, propertyId: property._id, alertType: 'new_listing' },
          { emailSent: true, emailSentAt: new Date() }
        );

        await sendNewListingPush(
          String(user._id),
          search.name,
          String(property._id),
          property.title || `${property.address}, ${property.city}`,
          1
        );

        alertsSent++;
        cronLogger.info(`   ✉️ Instant alert email sent to ${user.email}`);
      } catch (emailError) {
        cronLogger.error(`   ❌ Failed to send instant alert email to ${user.email}:`, emailError);
      }
    }

    cronLogger.info(`✅ Instant alerts processed for property ${propertyId}: ${alertsSent} alerts sent`);

    // Notify followers of the agent and agency who posted this listing
    await processAgentAgencyFollowerAlerts(property);
  } catch (error) {
    cronLogger.error(`❌ Error processing instant alerts for property ${propertyId}:`, error);
    // Don't throw - we don't want to break the property creation flow
  }
}

/**
 * Run all property alert jobs
 */
/**
 * Process instant price change alerts for a specific property
 * Called immediately when a property price changes (drop or increase)
 * Notifies:
 * 1. Users who have this property in favorites (with price alerts enabled)
 * 2. Users whose saved searches match this property
 */
export async function processInstantPriceDropForProperty(
  propertyId: string,
  newPrice: number,
  previousPrice: number
): Promise<void> {
  const isPriceDrop = newPrice < previousPrice;
  const changeLabel = isPriceDrop ? 'drop' : 'increase';
  cronLogger.info(`🔔 Processing instant price ${changeLabel} alerts for property ${propertyId}: €${previousPrice} → €${newPrice}`);

  try {
    const property = await Property.findById(propertyId);
    if (!property) return;

    const priceChange = Math.abs(previousPrice - newPrice);
    const percentageChange = Math.round((priceChange / previousPrice) * 100);

    // Only alert for significant changes (at least 1%)
    if (percentageChange < 1) {
      cronLogger.info(`   ⏭️ Price ${changeLabel} too small (${percentageChange}%), skipping alerts`);
      return;
    }

    const alertType = isPriceDrop ? 'price_drop' : 'price_increase';

    let alertsSent = 0;

    // 1. Alert users who have this property favorited
    const favorites = await Favorite.find({
      propertyId,
      priceAlertEnabled: true,
    }).populate('userId', 'email name subscription');

    for (const favorite of favorites) {
      const user = favorite.userId as any;
      if (!user?.email || !user?.subscription) continue;

      const { tier, status } = user.subscription;
      if (!ALERT_ELIGIBLE_TIERS.includes(tier) || !ALERT_ELIGIBLE_STATUSES.includes(status)) continue;

      // Skip if already alerted for this exact price
      if (favorite.lastAlertedPrice && favorite.lastAlertedPrice === newPrice) continue;

      try {
        await PropertyAlert.create({
          userId: user._id,
          propertyId: property._id,
          alertType,
          previousPrice,
          newPrice,
          percentageChange: isPriceDrop ? -percentageChange : percentageChange,
          emailSent: true,
          emailSentAt: new Date(),
        });

        await sendPriceDropAlert({
          recipientEmail: user.email,
          recipientName: user.name || 'User',
          property: {
            id: String(property._id),
            title: property.title || `${property.address}, ${property.city}`,
            address: property.address,
            city: property.city,
            previousPrice,
            newPrice,
            percentageDrop: percentageChange,
            isPriceIncrease: !isPriceDrop,
            beds: property.beds ?? 0,
            baths: property.baths ?? 0,
            sqft: property.sqft,
            imageUrl: property.imageUrl,
          },
        });

        await Favorite.updateOne({ _id: favorite._id }, { lastAlertedPrice: newPrice });
        await sendPriceChangePush(String(user._id), String(property._id), property.title || `${property.address}, ${property.city}`, previousPrice, newPrice, percentageChange, isPriceDrop);
        alertsSent++;
        cronLogger.info(`   ✉️ Sent price ${changeLabel} alert to ${user.email} (favorite)`);
      } catch (err) {
        cronLogger.error(`   Failed to send favorite price ${changeLabel} alert to ${user.email}:`, err);
      }
    }

    // 2. Alert users whose saved searches match this property
    const savedSearches = await SavedSearch.find({
      alertsEnabled: { $ne: false },
    }).populate('userId', 'email name subscription');

    // Track which users already got an alert from favorites to avoid duplicates
    const alertedUserIds = new Set(
      favorites
        .filter(f => (f.userId as any)?._id)
        .map(f => String((f.userId as any)._id))
    );

    const matches = await matchesFor(savedSearches, [property._id]);

    for (const search of savedSearches) {
      const user = search.userId as any;
      if (!user?.email || !user?.subscription) continue;

      // Skip users already alerted via favorites
      if (alertedUserIds.has(String(user._id))) continue;

      const { tier, status } = user.subscription;
      if (!ALERT_ELIGIBLE_TIERS.includes(tier) || !ALERT_ELIGIBLE_STATUSES.includes(status)) continue;

      if (!matches.get(search)?.size) continue;

      try {
        await PropertyAlert.create({
          userId: user._id,
          propertyId: property._id,
          alertType,
          savedSearchId: search._id,
          previousPrice,
          newPrice,
          percentageChange: isPriceDrop ? -percentageChange : percentageChange,
          emailSent: true,
          emailSentAt: new Date(),
        });

        await sendSavedSearchPriceDropAlert({
          recipientEmail: user.email,
          recipientName: user.name || 'User',
          searchName: search.name,
          property: {
            id: String(property._id),
            title: property.title || `${property.address}, ${property.city}`,
            address: property.address,
            city: property.city,
            previousPrice,
            newPrice,
            percentageDrop: percentageChange,
            isPriceIncrease: !isPriceDrop,
            beds: property.beds ?? 0,
            baths: property.baths ?? 0,
            sqft: property.sqft,
            imageUrl: property.imageUrl,
          },
        });

        await sendPriceChangePush(String(user._id), String(property._id), property.title || `${property.address}, ${property.city}`, previousPrice, newPrice, percentageChange, isPriceDrop);
        alertedUserIds.add(String(user._id));
        alertsSent++;
        cronLogger.info(`   ✉️ Sent price ${changeLabel} alert to ${user.email} (saved search: "${search.name}")`);
      } catch (err) {
        cronLogger.error(`   Failed to send saved search price ${changeLabel} alert to ${user.email}:`, err);
      }
    }

    cronLogger.info(`✅ Instant price ${changeLabel} alerts: ${alertsSent} sent for property ${propertyId}`);
  } catch (error) {
    cronLogger.error(`❌ Error processing instant price ${changeLabel} alerts for ${propertyId}:`, error);
  }
}
