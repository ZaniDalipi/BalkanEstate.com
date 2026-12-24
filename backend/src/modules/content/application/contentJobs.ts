import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { cleanupOldNews, fetchAndStoreNews } from './newsIngestion';

export const contentJobs: ScheduledJob[] = [
  {
    name: 'news fetch',
    schedule: '20 */4 * * *',
    requiresDatabase: true,
    run: async () => {
      const count = await fetchAndStoreNews();
      cronLogger.info(`📰 News fetch cron completed: ${count} new articles`);
    },
  },
  // Articles older than 3 months.
  {
    name: 'news cleanup',
    schedule: '0 3 * * *',
    requiresDatabase: true,
    run: async () => {
      const count = await cleanupOldNews(3);
      cronLogger.info(`🗑️ News cleanup cron completed: ${count} old articles removed`);
    },
  },
];
