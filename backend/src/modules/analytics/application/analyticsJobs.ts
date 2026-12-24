import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { runWeeklyStatsJobs } from './weeklyStatsJob';

export const analyticsJobs: ScheduledJob[] = [
  {
    name: 'weekly statistics emails',
    schedule: '0 9 * * 1',
    run: async () => {
      cronLogger.info('📊 Starting weekly statistics email job...');
      await runWeeklyStatsJobs();
      cronLogger.info('✅ Weekly statistics emails sent');
    },
  },
];
