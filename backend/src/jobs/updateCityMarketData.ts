import cron, { ScheduledTask } from 'node-cron';
import { updateAllCityMarketData } from '../services/cityMarketDataService';
import { refreshAllCityImages, seedMissingCityImages } from '../services/cityImageService';
import { runSourceUpdateCityMarketDigest } from './cityMarketDigestJob';
import { backfillCityPriceQuartersIfEmpty } from '../services/cityPriceQuarterService';
import { cronLogger } from '../infrastructure/logging/logger';

/**
 * Biweekly City Market Data Update Job
 *
 * Runs twice per month (1st and 15th at 3 AM) to fetch fresh market data
 * from Gemini API and update the database.
 *
 * Schedule: '0 3 1,15 * *'
 * - 0 3: At 3:00 AM
 * - 1,15: On the 1st and 15th day of the month
 * - * *: Every month, every day of the week
 */

let updateJob: ScheduledTask | null = null;
let imageJob: ScheduledTask | null = null;

export function startCityMarketDataUpdateJob(): void {
  // Prevent multiple instances
  if (updateJob) {
    cronLogger.info('⚠️ City market data update job is already running');
    return;
  }

  // Schedule: Twice per month on 1st and 15th at 3 AM
  updateJob = cron.schedule('0 3 1,15 * *', async () => {
    cronLogger.info('⏰ Biweekly city market data update triggered');

    try {
      await updateAllCityMarketData();
      cronLogger.info('✅ Biweekly market data update completed successfully');
      // Seed images for any newly added cities
      await seedMissingCityImages();
    } catch (error) {
      cronLogger.error('❌ Biweekly market data update failed:', error);
    }

    // Snapshot the refreshed figures and, if a city moved sharply, tell readers
    // now rather than at the next monthly digest. Runs even when the refresh
    // above partially failed: the cities that did update are still worth
    // reporting, and the digest sends nothing when nothing changed.
    try {
      await runSourceUpdateCityMarketDigest();
    } catch (error) {
      cronLogger.error('❌ Post-refresh city market digest failed:', error);
    }
  }, {
    timezone: 'Europe/Belgrade', // Use Balkan timezone
  });

  cronLogger.info('✅ City market data update job scheduled (biweekly: 1st & 15th at 3 AM)');

  // Monthly city image refresh: 1st of each month at 4 AM
  if (!imageJob) {
    imageJob = cron.schedule('0 4 1 * *', async () => {
      cronLogger.info('⏰ Monthly city image refresh triggered');
      try {
        await refreshAllCityImages();
        cronLogger.info('✅ Monthly city image refresh completed');
      } catch (error) {
        cronLogger.error('❌ Monthly city image refresh failed:', error);
      }
    }, { timezone: 'Europe/Belgrade' });
    cronLogger.info('✅ City image refresh job scheduled (monthly: 1st at 4 AM)');
  }

  // Auto-seed images for any cities that don't have one yet (runs once on startup)
  setTimeout(() => {
    seedMissingCityImages().catch(error => {
      cronLogger.error('❌ Auto-seed city images failed:', error);
    });
  }, 10_000); // 10s delay to let DB fully connect

  // Seed the quarterly price history from existing snapshots on a fresh deployment.
  setTimeout(() => {
    backfillCityPriceQuartersIfEmpty().catch(error => {
      cronLogger.error('❌ City price quarter backfill failed:', error);
    });
  }, 15_000);
}

export function stopCityMarketDataUpdateJob(): void {
  if (updateJob) {
    updateJob.stop();
    updateJob = null;
    cronLogger.info('⏹️ City market data update job stopped');
  }
  if (imageJob) {
    imageJob.stop();
    imageJob = null;
    cronLogger.info('⏹️ City image refresh job stopped');
  }
}

/**
 * Manually trigger market data update (useful for testing or immediate updates)
 */
export async function triggerMarketDataUpdate(): Promise<void> {
  cronLogger.info('🔄 Manually triggering city market data update...');
  await updateAllCityMarketData();
}
