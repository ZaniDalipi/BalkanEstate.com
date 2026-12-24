import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { runMediaRetention } from './mediaRetentionService';
import { cleanupOrphanedTempImages } from './mediaService';

export const mediaJobs: ScheduledJob[] = [
  // Photos uploaded as drafts by abandoned listing forms are otherwise stored forever.
  {
    name: 'temp image cleanup',
    schedule: '30 3 * * *',
    requiresDatabase: true,
    run: async () => {
      const count = await cleanupOrphanedTempImages(48);
      cronLogger.info(`🧹 Temp image cleanup completed: ${count} orphaned uploads removed`);
    },
  },
  // Clears stored media of listings deleted/sold longer ago than
  // MEDIA_RETENTION_*_YEARS (defaults 1 / 2). Small batches: a backlog drains over several nights.
  {
    name: 'media retention',
    schedule: '15 4 * * *',
    requiresDatabase: true,
    run: async () => {
      const result = await runMediaRetention();
      cronLogger.info(
        `🧹 Media retention completed: ${result.deletedArchivesPurged} deleted, ${result.soldListingsPurged} sold listings cleared (${result.failures} failures)`
      );
    },
  },
];
