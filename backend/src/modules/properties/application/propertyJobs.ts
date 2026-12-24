import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { processExpiredRentals } from './rentalExpiryJob';

export const propertyJobs: ScheduledJob[] = [
  // A home whose rentedUntil date has passed is offered for rent again.
  {
    name: 'rental expiry check',
    schedule: '45 * * * *',
    requiresDatabase: true,
    run: async () => {
      cronLogger.info('🏠 Checking for expired rentals to auto-release...');
      const count = await processExpiredRentals();
      if (count > 0) {
        cronLogger.info(`✅ Auto-released ${count} expired rental(s)`);
      }
    },
  },
];
