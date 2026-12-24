import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { cleanupOldPatterns } from '../domain/userActivity';

export const userJobs: ScheduledJob[] = [
  {
    name: 'activity pattern cleanup',
    schedule: '0 0 * * *',
    run: async () => {
      cronLogger.info('🧹 Cleaning up old activity patterns...');
      cleanupOldPatterns();
      cronLogger.info('✅ Activity patterns cleanup complete');
    },
  },
];
