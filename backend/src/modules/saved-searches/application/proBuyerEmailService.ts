/**
 * Pro Buyer Email Service
 *
 * Handles intelligent email delivery for pro buyers based on:
 * - User activity patterns (hot hours)
 * - Search behavior and preferences
 * - Property matches and price changes
 *
 * Features:
 * - Tracks user activity times to identify optimal email delivery windows
 * - Analyzes search patterns to send relevant property suggestions
 * - Sends price drop alerts for saved properties
 */

import { User } from '../../users/models';
import { Property } from '../../properties/models';
import SavedSearch from '../infrastructure/models/SavedSearch';
import { sendPropertyAlert, sendPriceDropAlert } from '../../notifications';
import { newestMatches } from './matchSavedSearch';
import { activityPatternOf, isHotHour } from '../../users';
import { emailLogger } from '../../../infrastructure/logging/logger';
import { escapeRegex } from '../../../shared/utils/escapeRegex';

/**
 * Find matching properties for a user based on their search patterns
 */
export const findMatchingProperties = async (
  userId: string,
  limit: number = 5
): Promise<any[]> => {
  const pattern = activityPatternOf(userId);

  // Also check saved searches
  const savedSearches = await SavedSearch.find({
    userId,
    alertsEnabled: true,
  }).lean();

  // From activity pattern
  let fromPattern: any[] = [];
  if (pattern?.lastSearchCriteria) {
    const criteria = pattern.lastSearchCriteria;
    const query: any = { status: 'active' };

    // The searched place as written (it comes from the query string), never as a pattern
    if (criteria.city) query.city = { $regex: escapeRegex(criteria.city), $options: 'i' };
    if (criteria.country) query.country = { $regex: escapeRegex(criteria.country), $options: 'i' };
    if (criteria.propertyType) query.propertyType = criteria.propertyType;
    if (criteria.minPrice || criteria.maxPrice) {
      query.price = {};
      if (criteria.minPrice) query.price.$gte = criteria.minPrice;
      if (criteria.maxPrice) query.price.$lte = criteria.maxPrice;
    }
    if (criteria.minBeds) query.beds = { $gte: criteria.minBeds };

    fromPattern = await Property.find(query).sort({ createdAt: -1 }).limit(limit).lean();
  }

  // From saved searches
  const fromSearches = await newestMatches(savedSearches, limit);

  // Each listing once, newer ones first
  const properties = [...new Map([...fromPattern, ...fromSearches].map((p) => [String(p._id), p])).values()]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);

  return properties;
};

/**
 * Send property recommendations to pro buyers during hot hours
 */
export const sendHotHourRecommendations = async (): Promise<{
  sent: number;
  skipped: number;
  errors: number;
}> => {
  const stats = { sent: 0, skipped: 0, errors: 0 };

  // Find pro users who have been active recently
  const proBuyers = await User.find({
    'proSubscription.isActive': true,
    isEmailVerified: true,
  }).lean();

  for (const buyer of proBuyers) {
    try {
      const userId = String(buyer._id);

      // Check if it's a hot hour for this user
      if (!isHotHour(userId)) {
        stats.skipped++;
        continue;
      }

      // Check if user has been active recently (within last 7 days)
      const pattern = activityPatternOf(userId);
      if (pattern) {
        const daysSinceActive = (Date.now() - pattern.lastActiveAt.getTime()) / (1000 * 60 * 60 * 24);
        if (daysSinceActive > 7) {
          stats.skipped++;
          continue;
        }
      }

      // Find matching properties
      const matchingProperties = await findMatchingProperties(userId, 3);
      if (matchingProperties.length === 0) {
        stats.skipped++;
        continue;
      }

      // Send property alert for the top match
      const topProperty = matchingProperties[0];
      await sendPropertyAlert({
        recipientEmail: buyer.email,
        recipientName: buyer.name,
        searchName: 'Your Search Preferences',
        property: {
          id: String(topProperty._id),
          title: topProperty.title || 'Property Listing',
          address: topProperty.address || '',
          city: topProperty.city,
          price: topProperty.price,
          beds: topProperty.beds || 0,
          baths: topProperty.baths || 0,
          sqft: topProperty.sqft || 0,
          imageUrl: topProperty.imageUrl || '',
        },
      });

      // Sent hot hour recommendation
      stats.sent++;
    } catch (error) {
      emailLogger.error('[proBuyerEmailService] Error sending hot hour recommendation:', error);
      stats.errors++;
    }
  }

  return stats;
};

/**
 * Send price drop alerts for saved properties
 */
export const sendPriceDropAlerts = async (
  propertyId: string,
  previousPrice: number,
  newPrice: number
): Promise<void> => {
  // Find users who have this property saved
  const usersWithSaved = await User.find({
    savedHomes: propertyId,
    isEmailVerified: true,
  }).lean();

  const property = await Property.findById(propertyId).lean();
  if (!property) {
    emailLogger.error(`[proBuyerEmailService] Property ${propertyId} not found for price drop alert`);
    return;
  }

  const percentageDrop = Math.round(((previousPrice - newPrice) / previousPrice) * 100);

  for (const user of usersWithSaved) {
    try {
      await sendPriceDropAlert({
        recipientEmail: user.email,
        recipientName: user.name,
        property: {
          id: String(property._id),
          title: property.title || 'Property Listing',
          address: property.address || '',
          city: property.city,
          previousPrice,
          newPrice,
          percentageDrop,
          beds: property.beds || 0,
          baths: property.baths || 0,
          sqft: property.sqft || 0,
          imageUrl: property.imageUrl || '',
        },
      });

      // Sent price drop alert
    } catch (error) {
      emailLogger.error('[proBuyerEmailService] Error sending price drop alert:', error);
    }
  }
};
