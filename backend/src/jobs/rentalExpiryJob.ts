import { cronLogger } from '../utils/logger';
import Property from '../models/Property';
import { endPassedRental } from '../modules/properties';
import { invalidateCache } from '../middleware/cache';

/**
 * Rental Expiry Job
 *
 * Automatically marks rented properties as available when their
 * rentedUntil date has passed. Runs hourly via cron.
 *
 * When a property's rentedUntil date expires:
 * 1. Status changes from 'rented' to 'active', or it stays hidden when the owner has no place left
 * 2. Rental period is saved to rentalHistory
 * 3. Owner's listing count is incremented back
 * 4. Cache is invalidated for immediate visibility
 */
export const processExpiredRentals = async (): Promise<number> => {
  // Use start of today so properties rented until today stay rented all day
  // and only get released the next day
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Find all rented properties where the rental period ended before today
  // (rentedUntil < today means the date has fully passed)
  const expiredRentals = await Property.find({
    status: 'rented',
    rentedUntil: { $lt: today },
  });

  if (expiredRentals.length === 0) {
    return 0;
  }

  let processed = 0;

  for (const property of expiredRentals) {
    try {
      const now = await endPassedRental(property);

      cronLogger.info(
        `🏠 Rental over, now ${now}: ${property.title || property._id} (owner: ${property.sellerId})`
      );
      processed++;
    } catch (error) {
      cronLogger.error(
        `Failed to auto-release rental ${property._id}:`,
        error
      );
    }
  }

  // Invalidate cache if any properties were updated
  if (processed > 0) {
    invalidateCache('/api/properties');
  }

  return processed;
};
