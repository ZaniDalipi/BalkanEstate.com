import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { processDeferredListingReplay, processListingIngest } from './listingIngestJob';

export const feedJobs: ScheduledJob[] = [
  // Every enabled listing source. Adapters apply robots.txt and per-host rate limits.
  {
    name: 'listing ingest',
    schedule: '30 */6 * * *',
    requiresDatabase: true,
    run: processListingIngest,
  },
  // Listings skipped because their owner hit the monthly limit. Hourly on the 1st:
  // the owner's counter resets on first save, so this keeps retrying.
  {
    name: 'deferred listing replay',
    schedule: '15 * 1 * *',
    requiresDatabase: true,
    run: processDeferredListingReplay,
  },
];
