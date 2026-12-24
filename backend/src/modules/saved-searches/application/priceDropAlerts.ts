import { Property, PriceHistory } from '../../properties/models';
import SavedSearch from '../infrastructure/models/SavedSearch';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { matchesFor } from './matchSavedSearch';
import { Favorite } from '../../saved-items/models';
import PropertyAlert from '../infrastructure/models/PropertyAlert';
import { sendPriceDropAlert, sendSavedSearchPriceDropAlert } from '../../notifications';
import { ALERT_ELIGIBLE_STATUSES, ALERT_ELIGIBLE_TIERS, sendPriceChangePush } from './alertDelivery';

/**
 * Process price drop alerts for favorited properties
 */
export async function processPriceDropAlerts(): Promise<void> {
  cronLogger.info('🔔 Processing price drop alerts...');

  try {
    // Get all favorites with price alerts enabled
    const favorites = await Favorite.find({
      priceAlertEnabled: true,
    }).populate('userId', 'email name subscription').populate('propertyId', 'title address city price beds baths sqft imageUrl');

    if (favorites.length === 0) {
      cronLogger.info('   No favorites with price alerts enabled');
      return;
    }

    // Allow all registered users — no subscription = free tier, still eligible
    const eligibleFavorites = favorites.filter(fav => {
      const user = fav.userId as any;
      if (!user) return false;
      if (!user.subscription) return true;

      const { tier, status } = user.subscription;
      return ALERT_ELIGIBLE_TIERS.includes(tier) && ALERT_ELIGIBLE_STATUSES.includes(status);
    });

    cronLogger.info(`   ${favorites.length} favorites with alerts, ${eligibleFavorites.length} eligible`);

    if (eligibleFavorites.length === 0) {
      cronLogger.info('   No users with eligible subscriptions');
      return;
    }

    let alertsSent = 0;

    for (const favorite of eligibleFavorites) {
      const user = favorite.userId as any;
      const property = favorite.propertyId as any;

      if (!user || !user.email || !property) continue;

      // Check if price has dropped
      const currentPrice = property.price;
      const savedPrice = favorite.priceAtSave || favorite.lastAlertedPrice || currentPrice;

      if (currentPrice >= savedPrice) continue;

      // Calculate price drop
      const priceDrop = savedPrice - currentPrice;
      const percentageDrop = Math.round((priceDrop / savedPrice) * 100);

      // Only alert for significant drops (at least 1%)
      if (percentageDrop < 1) continue;

      // Check if we already sent an alert for this price
      if (favorite.lastAlertedPrice && favorite.lastAlertedPrice <= currentPrice) continue;

      cronLogger.info(`   Price drop: ${property.address} - €${savedPrice} → €${currentPrice} (-${percentageDrop}%)`);

      // Create alert
      await PropertyAlert.create({
        userId: user._id,
        propertyId: property._id,
        alertType: 'price_drop',
        previousPrice: savedPrice,
        newPrice: currentPrice,
        percentageChange: -percentageDrop,
        emailSent: false,
      });

      // Send email
      try {
        await sendPriceDropAlert({
          recipientEmail: user.email,
          recipientName: user.name || 'User',
          property: {
            id: String(property._id),
            title: property.title || `${property.address}, ${property.city}`,
            address: property.address,
            city: property.city,
            previousPrice: savedPrice,
            newPrice: currentPrice,
            percentageDrop,
            beds: property.beds ?? 0,
            baths: property.baths ?? 0,
            sqft: property.sqft,
            imageUrl: property.imageUrl,
          },
        });

        // Update favorite with last alerted price
        await Favorite.updateOne(
          { _id: favorite._id },
          { lastAlertedPrice: currentPrice }
        );

        // Mark alert as sent
        await PropertyAlert.updateOne(
          { userId: user._id, propertyId: property._id, alertType: 'price_drop', emailSent: false },
          { emailSent: true, emailSentAt: new Date() }
        );

        await sendPriceChangePush(
          String(user._id),
          String(property._id),
          property.title || `${property.address}, ${property.city}`,
          savedPrice,
          currentPrice,
          percentageDrop,
          true
        );

        alertsSent++;
      } catch (emailError) {
        cronLogger.error('   Failed to send price drop email:', emailError);
      }
    }

    cronLogger.info(`✅ Price drop alerts (favorites) processed: ${alertsSent} alerts sent`);

    // ====================================================
    // SAVED SEARCH PRICE DROP ALERTS
    // Check properties that had recent price changes against saved searches
    // ====================================================
    await processSavedSearchPriceDropAlerts();

  } catch (error) {
    cronLogger.error('❌ Error processing price drop alerts:', error);
    throw error;
  }
}

/**
 * Process price drop/increase alerts for saved searches (scheduled)
 * Finds properties with recent price changes and checks them against saved searches
 */
async function processSavedSearchPriceDropAlerts(): Promise<void> {
  cronLogger.info('🔔 Processing saved search price change alerts...');

  try {
    // Find price changes from the last 2 hours (the cron runs hourly, use 2h for safety overlap)
    const since = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const recentPriceChanges = await PriceHistory.find({
      changeType: { $in: ['increase', 'decrease'] },
      changedAt: { $gte: since },
    });

    if (recentPriceChanges.length === 0) {
      cronLogger.info('   No recent price changes found');
      return;
    }

    cronLogger.info(`   Found ${recentPriceChanges.length} recent price changes`);

    // Get all saved searches with alerts enabled
    const savedSearches = await SavedSearch.find({
      alertsEnabled: { $ne: false },
    }).populate('userId', 'email name subscription');

    // Filter to eligible users
    const eligibleSearches = savedSearches.filter(search => {
      const user = search.userId as any;
      if (!user || !user.subscription) return false;
      const { tier, status } = user.subscription;
      return ALERT_ELIGIBLE_TIERS.includes(tier) && ALERT_ELIGIBLE_STATUSES.includes(status);
    });

    if (eligibleSearches.length === 0) {
      cronLogger.info('   No eligible saved searches with alerts');
      return;
    }

    cronLogger.info(`   ${eligibleSearches.length} eligible saved searches to check`);

    let alertsSent = 0;

    // Process each price change
    for (const priceChange of recentPriceChanges) {
      const property = await Property.findById(priceChange.propertyId);
      if (!property || property.status !== 'active') continue;

      const previousPrice = priceChange.previousPrice;
      const newPrice = priceChange.price;
      if (!previousPrice || previousPrice === newPrice) continue;

      const isPriceDrop = newPrice < previousPrice;
      const priceChangeAmount = Math.abs(previousPrice - newPrice);
      const percentageChange = Math.round((priceChangeAmount / previousPrice) * 100);

      // Only alert for significant changes (at least 1%)
      if (percentageChange < 1) continue;

      const alertType = isPriceDrop ? 'price_drop' : 'price_increase';
      const changeLabel = isPriceDrop ? 'drop' : 'increase';
      const matches = await matchesFor(eligibleSearches, [property._id]);

      for (const search of eligibleSearches) {
        const user = search.userId as any;
        if (!user?.email) continue;

        if (!matches.get(search)?.size) continue;

        // Check if we already sent an alert for this price change (avoid duplicates)
        const existingAlert = await PropertyAlert.findOne({
          userId: user._id,
          propertyId: property._id,
          alertType,
          newPrice,
          createdAt: { $gte: since },
        });

        if (existingAlert) continue;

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

          await sendPriceChangePush(
            String(user._id),
            String(property._id),
            property.title || `${property.address}, ${property.city}`,
            previousPrice,
            newPrice,
            percentageChange,
            isPriceDrop
          );

          alertsSent++;
          cronLogger.info(`   ✉️ Sent price ${changeLabel} alert to ${user.email} (saved search: "${search.name}", property: ${property.title || property.address})`);
        } catch (err) {
          cronLogger.error(`   Failed to send saved search price ${changeLabel} alert to ${user.email}:`, err);
        }
      }
    }

    cronLogger.info(`✅ Saved search price change alerts processed: ${alertsSent} alerts sent`);
  } catch (error) {
    cronLogger.error('❌ Error processing saved search price change alerts:', error);
  }
}
