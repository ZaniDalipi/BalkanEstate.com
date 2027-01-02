import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { expireFeaturedSubscriptions, remindExpiringFeaturedSubscriptions } from './featuredSubscriptionExpiry';

/** Featured agency placements: reminders before they end, and ending them. */
export const promotionJobs: ScheduledJob[] = [
  {
    name: 'expiring subscriptions check',
    schedule: '0 10 * * *',
    requiresDatabase: true,
    run: remindExpiringFeaturedSubscriptions,
  },
  {
    name: 'expired subscriptions update',
    schedule: '0 * * * *',
    requiresDatabase: true,
    run: expireFeaturedSubscriptions,
  },
];
