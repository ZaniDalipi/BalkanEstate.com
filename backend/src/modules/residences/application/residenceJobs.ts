import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { runResidenceBillingJob } from './billing/residenceBillingJob';

export const residenceJobs: ScheduledJob[] = [
  // Trial reminders, offline notices, plan coverage.
  {
    name: 'residence billing',
    schedule: '7 8 * * *',
    requiresDatabase: true,
    run: async () => {
      const r = await runResidenceBillingJob();
      cronLogger.info(`🏢 Residence billing: ${r.reminders} reminder(s), ${r.owners} owner(s) recomputed, ${r.backfilled} backfilled`);
    },
  },
];
