/**
 * Brings every account in line with its plan records, its agency and its listings.
 *
 * Usage:
 *   npx ts-node src/scripts/syncAllSubscriptionCounters.ts
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { refreshAllAccounts } from '../modules/agencies';
import { scriptLogger } from '../utils/logger';

const log = scriptLogger.child('SyncSubCounters');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const run = async (): Promise<void> => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/balkan-estate');
  const { total, synced, failed } = await refreshAllAccounts();
  log.info(`Synced ${synced} of ${total} accounts, ${failed} failed`);
};

run()
  .catch((error: unknown) => {
    log.error('Sync failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
