import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { refreshPassedEventDates } from './listingEventDates';
import { processListingEventReminders } from './listingEventReminderJob';
import { processOpenHouseReminders } from './openHouseReminderJob';

export const visitJobs: ScheduledJob[] = [
  // A day before and about 2 hours before.
  {
    name: 'open house reminders',
    schedule: '*/15 * * * *',
    requiresDatabase: true,
    run: async () => {
      const count = await processOpenHouseReminders();
      if (count > 0) cronLogger.info(`🏡 Sent ${count} open house reminder(s)`);
      const saved = await processListingEventReminders();
      if (saved > 0) cronLogger.info(`🔨 Sent ${saved} saved-home open house / auction reminder(s)`);
      // Move listings past an event on to their next one (or clear it).
      await refreshPassedEventDates();
    },
  },
];
