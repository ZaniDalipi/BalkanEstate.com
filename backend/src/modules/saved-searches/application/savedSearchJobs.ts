import { cronLogger } from '../../../infrastructure/logging/logger';
import type { ScheduledJob } from '../../../infrastructure/jobs/scheduledJob';
import { sendHotHourRecommendations } from './proBuyerEmailService';
import { processNewListingAlerts } from './newListingAlerts';
import { processPriceDropAlerts } from './priceDropAlerts';

export const savedSearchJobs: ScheduledJob[] = [
  {
    name: 'instant property alerts',
    schedule: '*/15 * * * *',
    run: async () => {
      await processNewListingAlerts('instant');
    },
  },
  {
    name: 'daily property alerts',
    schedule: '0 8 * * *',
    run: async () => {
      cronLogger.info('📬 Processing daily property alerts...');
      await processNewListingAlerts('daily');
      cronLogger.info('✅ Daily alerts sent');
    },
  },
  {
    name: 'weekly property alerts',
    schedule: '0 8 * * 0',
    run: async () => {
      cronLogger.info('📬 Processing weekly property alerts...');
      await processNewListingAlerts('weekly');
      cronLogger.info('✅ Weekly alerts sent');
    },
  },
  {
    name: 'price drop alerts',
    schedule: '30 * * * *',
    run: processPriceDropAlerts,
  },
  // Recommendations during each buyer's most active hours.
  {
    name: 'pro buyer hot hours',
    schedule: '0 * * * *',
    run: async () => {
      cronLogger.info('🔥 Processing pro buyer hot hour recommendations...');
      const stats = await sendHotHourRecommendations();
      cronLogger.info(`✅ Hot hour emails: ${stats.sent} sent, ${stats.skipped} skipped, ${stats.errors} errors`);
    },
  },
];
