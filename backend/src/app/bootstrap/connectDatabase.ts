import connectDB from '../../infrastructure/database/database';
import { runScoreBackfill } from '../../jobs/scoreBackfillJob';
import { removeDuplicateCities } from '../../services/cityDuplicateCleanup';
import { ensureAllFeaturedCitiesExist } from '../../services/cityMarketDataService';
import { startAutoMediaMigration } from '../../services/media/autoMigration';
import { initializeDatabase } from './initDatabase';
import { serverLogger } from '../../infrastructure/logging/logger';

const SCORE_BACKFILL_DELAY_MS = 5000;

/** Connects to MongoDB, then runs the start-up data checks in the background. */
export const connectDatabase = (): void => {
  connectDB(initializeDatabase).then(() => {
    // Seed any cities added to FEATURED_CITIES that aren't yet in the DB.
    // Safe to call every startup — skips cities that already exist.
    // Duplicates first (and the unique index that keeps them out), then seeding.
    removeDuplicateCities()
      .catch(err => serverLogger.error('Failed to remove duplicate cities:', err))
      .then(() => ensureAllFeaturedCitiesExist())
      .catch(err => serverLogger.error('Failed to seed featured cities:', err));
    // Cloudinary → R2, once, in the background (only with MEDIA_MIGRATE_ON_START=true).
    void startAutoMediaMigration();
  });
};

/**
 * Fills in agent and agency records with score=0, in the background so it never
 * delays the start. The delay lets the database connection come up first.
 */
export const scheduleScoreBackfill = (): NodeJS.Timeout =>
  setTimeout(() => {
    runScoreBackfill()
      .then(r => {
        if (r.agentsUpdated > 0 || r.agenciesUpdated > 0) {
          serverLogger.info(`📊 Score backfill complete — agents: ${r.agentsUpdated}, agencies: ${r.agenciesUpdated}`);
        }
        if (r.errors.length > 0) {
          serverLogger.warn(`⚠️ Score backfill errors: ${r.errors.join('; ')}`);
        }
      })
      .catch(err => serverLogger.error('Score backfill failed:', err));
  }, SCORE_BACKFILL_DELAY_MS);
