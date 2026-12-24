import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { runScoreFullRefresh } from './scoreBackfillJob';

export const agencyJobs: ScheduledJob[] = [
  // Agent and agency scores, for records changed outside the pre-save hook.
  {
    name: 'score refresh',
    schedule: '0 3 * * 1',
    requiresDatabase: true,
    run: async () => {
      cronLogger.info('📊 Weekly score refresh starting...');
      const result = await runScoreFullRefresh();
      cronLogger.info(`📊 Weekly score refresh done — agents: ${result.agentsUpdated}, agencies: ${result.agenciesUpdated}, errors: ${result.errors.length}`);
      if (result.errors.length > 0) {
        cronLogger.warn(`⚠️ Score refresh errors: ${result.errors.join('; ')}`);
      }
    },
  },
];
