import { cronLogger } from '../../infrastructure/logging/logger';
import { scheduleJobs, type ScheduledJob } from '../../infrastructure/jobs/scheduledJob';
import { agencyJobs } from '../../modules/agencies/module';
import { analyticsJobs } from '../../modules/analytics/module';
import { billingJobs } from '../../modules/billing/module';
import { contentJobs } from '../../modules/content/module';
import { marketJobs } from '../../modules/market/module';
import { mediaJobs } from '../../modules/media/module';
import { promotionJobs } from '../../modules/promotions/module';
import { propertyJobs, startPropertyStatsJob } from '../../modules/properties/module';
import { feedJobs } from '../../modules/property-feeds/module';
import { residenceJobs } from '../../modules/residences/module';
import { savedSearchJobs } from '../../modules/saved-searches/module';
import { userJobs } from '../../modules/users/module';
import { visitJobs } from '../../modules/visits/module';

/** Every module's scheduled jobs. A job runs in this process only: run one server instance with jobs. */
export const scheduledJobs: readonly ScheduledJob[] = [
  ...agencyJobs,
  ...analyticsJobs,
  ...billingJobs,
  ...contentJobs,
  ...marketJobs,
  ...mediaJobs,
  ...promotionJobs,
  ...propertyJobs,
  ...feedJobs,
  ...residenceJobs,
  ...savedSearchJobs,
  ...userJobs,
  ...visitJobs,
];

/** Puts every job on its schedule. Called once the server listens; graceful shutdown stops all cron tasks. */
export const registerJobs = (): void => {
  scheduleJobs(scheduledJobs);
  startPropertyStatsJob(); // hourly, and once shortly after start
  cronLogger.info(`🕐 ${scheduledJobs.length + 1} scheduled jobs started`);
};
