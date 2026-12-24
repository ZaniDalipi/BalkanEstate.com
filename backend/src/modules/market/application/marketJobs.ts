import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { runMonthlyCityMarketDigest } from './cityMarketDigestJob';

export const marketJobs: ScheduledJob[] = [
  // A day after the market-data refresh (1st, 03:00 Europe/Belgrade), so the digest
  // compares figures that have landed. Does nothing when the refresh already sent
  // one for a sharp move.
  {
    name: 'city market digest',
    schedule: '0 9 2 * *',
    requiresDatabase: true,
    run: async () => {
      const result = await runMonthlyCityMarketDigest();
      cronLogger.info(
        `🌍 Monthly city market digest ${result.status}: ${result.citiesChanged} change(s), `
        + `${result.emailsSent} sent, ${result.emailsSkipped} skipped, ${result.emailsFailed} failed`
        + (result.note ? ` — ${result.note}` : ''),
      );
    },
  },
];
