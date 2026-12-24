/**
 * Remove duplicate city records, then make sure the unique index exists so
 * they cannot come back. Safe to run on every start.
 */

import CityMarketData from '../infrastructure/models/CityMarketData';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { duplicateIdsToRemove } from '../domain/cityDedupe';

export async function removeDuplicateCities(): Promise<number> {
  const records = await CityMarketData.find({}, {
    city: 1, country: 1, featured: 1, dataSource: 1, lastUpdated: 1,
  }).lean();

  const ids = duplicateIdsToRemove(records);
  if (ids.length > 0) {
    await CityMarketData.deleteMany({ _id: { $in: ids } });
    apiLogger.info(`🧹 Removed ${ids.length} duplicate city record(s)`);
  }

  // Built after the cleanup: with duplicates present the unique index cannot be created.
  await CityMarketData.createIndexes();
  return ids.length;
}
