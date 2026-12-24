import { Property } from '../../properties/models';
import SavedSearch from '../infrastructure/models/SavedSearch';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { hasSeen } from '../domain/seenListings';
import { matchesFor } from './matchSavedSearch';
import PropertyAlert from '../infrastructure/models/PropertyAlert';
import { sendPropertyAlert, sendNewListingsDigest } from '../../notifications';
import { ALERT_ELIGIBLE_STATUSES, ALERT_ELIGIBLE_TIERS, sendNewListingPush } from './alertDelivery';

/**
 * Process new listing alerts for all saved searches
 * Runs every 15 minutes for instant alerts, or as scheduled for daily/weekly
 */
export async function processNewListingAlerts(frequency: 'instant' | 'daily' | 'weekly' = 'instant'): Promise<void> {
  cronLogger.info(`🔔 Processing ${frequency} new listing alerts...`);

  try {
    // alertsEnabled: treat missing/undefined as true (legacy records pre-date the field)
    // alertFrequency: for 'instant' also match records where the field is absent (schema default)
    const frequencyQuery = frequency === 'instant'
      ? { $or: [{ alertFrequency: 'instant' }, { alertFrequency: { $exists: false } }] }
      : { alertFrequency: frequency };

    const savedSearches = await SavedSearch.find({
      alertsEnabled: { $ne: false },
      ...frequencyQuery,
    }).populate('userId', 'email name subscription');

    if (savedSearches.length === 0) {
      cronLogger.info('   No saved searches with alerts enabled');
      return;
    }

    // Filter: allow all registered users (no subscription = free tier, still eligible)
    const eligibleSearches = savedSearches.filter(search => {
      const user = search.userId as any;
      if (!user) return false;

      // Users with no subscription object are treated as free tier — still eligible
      if (!user.subscription) return true;

      const { tier, status } = user.subscription;
      const isEligibleTier = ALERT_ELIGIBLE_TIERS.includes(tier);
      const isActiveStatus = ALERT_ELIGIBLE_STATUSES.includes(status);

      return isEligibleTier && isActiveStatus;
    });

    cronLogger.info(`   ${savedSearches.length} saved searches, ${eligibleSearches.length} eligible`);

    // Time window: add 5-min overlap so clock skew between cron ticks
    // never silently drops a property that was created just before the previous run.
    // seenPropertyIds deduplication prevents double-notifications.
    let since: Date;
    switch (frequency) {
      case 'instant':
        since = new Date(Date.now() - 20 * 60 * 1000); // 15-min cron + 5-min overlap
        break;
      case 'daily':
        since = new Date(Date.now() - 25 * 60 * 60 * 1000); // 24 h + 1 h overlap
        break;
      case 'weekly':
        since = new Date(Date.now() - (7 * 24 + 1) * 60 * 60 * 1000); // 7 d + 1 h overlap
        break;
    }

    // Get new active properties created since the time window
    const newProperties = await Property.find({
      status: 'active',
      createdAt: { $gte: since },
    });

    if (newProperties.length === 0) {
      cronLogger.info('   No new properties found');
      return;
    }

    if (eligibleSearches.length === 0) {
      cronLogger.info('   No users with eligible subscriptions');
      return;
    }

    cronLogger.info(`   Found ${newProperties.length} new properties, checking ${eligibleSearches.length} eligible saved searches`);

    const matches = await matchesFor(eligibleSearches, newProperties.map(property => property._id));

    // Process each saved search (only for users with active subscriptions)
    for (const search of eligibleSearches) {
      const user = search.userId as any;
      if (!user || !user.email) continue;

      // Find matching properties
      const matchingProperties = newProperties.filter(property => {
        const id = String(property._id);
        return matches.get(search)?.has(id) && !hasSeen(search.seenPropertyIds, id);
      });

      if (matchingProperties.length === 0) continue;

      // Found matches for saved search

      // Create alerts and send notification
      const alertPromises = matchingProperties.map(property =>
        PropertyAlert.create({
          userId: user._id,
          propertyId: property._id,
          alertType: 'new_listing',
          savedSearchId: search._id,
          emailSent: false,
        })
      );
      await Promise.all(alertPromises);

      // Update seen property IDs
      const newSeenIds = matchingProperties.map(p => String(p._id));
      await SavedSearch.updateOne(
        { _id: search._id },
        {
          $addToSet: { seenPropertyIds: { $each: newSeenIds } },
          $set: { lastAlertSentAt: new Date() },
        }
      );

      // Send email notification
      try {
        if (frequency === 'instant' && matchingProperties.length <= 3) {
          // Send individual alerts for instant notifications
          for (const property of matchingProperties) {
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
          }

          // Send push notification for instant alerts
          const firstProperty = matchingProperties[0];
          await sendNewListingPush(
            String(user._id),
            search.name,
            String(firstProperty._id),
            firstProperty.title || `${firstProperty.address}, ${firstProperty.city}`,
            matchingProperties.length
          );
        } else {
          // Send digest for multiple properties or non-instant frequency
          await sendNewListingsDigest({
            recipientEmail: user.email,
            recipientName: user.name || 'User',
            searchName: search.name,
            properties: matchingProperties.map(p => ({
              id: String(p._id),
              title: p.title || `${p.address}, ${p.city}`,
              address: p.address,
              city: p.city,
              price: p.price,
              beds: p.beds ?? 0,
              baths: p.baths ?? 0,
              sqft: p.sqft,
              imageUrl: p.imageUrl,
            })),
            frequency,
          });

          // Mark all alerts as sent
          await PropertyAlert.updateMany(
            { userId: user._id, savedSearchId: search._id, emailSent: false },
            { emailSent: true, emailSentAt: new Date() }
          );

          // Push for digest: use the first property as the deep-link target
          const firstProperty = matchingProperties[0];
          await sendNewListingPush(
            String(user._id),
            search.name,
            String(firstProperty._id),
            firstProperty.title || `${firstProperty.address}, ${firstProperty.city}`,
            matchingProperties.length
          );
        }
      } catch (emailError) {
        cronLogger.error('   Failed to send property alert email:', emailError);
      }
    }

    cronLogger.info('✅ New listing alerts processed');
  } catch (error) {
    cronLogger.error('❌ Error processing new listing alerts:', error);
    throw error;
  }
}
