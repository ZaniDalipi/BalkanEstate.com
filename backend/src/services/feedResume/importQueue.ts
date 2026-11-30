import FeedImportQueueItem from '../../models/FeedImportQueueItem';
import type { RawListing } from '../listingAdapters/types';
import { gunzipText, gzipText } from './gzipJson';

/**
 * The listings an owner approved, kept until each one is imported, so an
 * import that was cut off can be continued with exactly what is left.
 */

/** Keep the approved listings, after any still waiting from an earlier import. */
export const enqueueImport = async (sourceId: unknown, raws: RawListing[]): Promise<void> => {
  if (raws.length === 0) return;
  const last = await FeedImportQueueItem.findOne({ source: sourceId }).sort({ order: -1 }).select('order').lean();
  const base = (last?.order ?? -1) + 1;
  await FeedImportQueueItem.bulkWrite(
    raws.map((raw, i) => ({
      updateOne: {
        filter: { source: sourceId, rawId: raw.id },
        update: { $set: { order: base + i, payload: gzipText(JSON.stringify(raw)), queuedAt: new Date() } },
        upsert: true,
      },
    })),
    { ordered: false }
  );
};

/** Every listing still waiting to be imported, in the order it was approved. */
export const loadImportQueue = async (sourceId: unknown): Promise<RawListing[]> => {
  const items = await FeedImportQueueItem.find({ source: sourceId }).sort({ order: 1 }).select('payload').lean();
  const raws: RawListing[] = [];
  for (const item of items) {
    try {
      raws.push(JSON.parse(gunzipText(item.payload)) as RawListing);
    } catch {
      // A damaged entry can't be imported; the owner can fetch that listing again.
    }
  }
  return raws;
};

/** This listing was processed (imported, updated, deferred or failed). */
export const dequeueImport = async (sourceId: unknown, rawId: string): Promise<void> => {
  await FeedImportQueueItem.deleteOne({ source: sourceId, rawId });
};

/** How many approved listings each source still has waiting. */
export const queuedImportCounts = async (sourceIds: unknown[]): Promise<Map<string, number>> => {
  if (sourceIds.length === 0) return new Map();
  const rows = await FeedImportQueueItem.aggregate<{ _id: unknown; n: number }>([
    { $match: { source: { $in: sourceIds } } },
    { $group: { _id: '$source', n: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.n]));
};

export const clearImportQueue = async (sourceIds: unknown[]): Promise<void> => {
  if (sourceIds.length === 0) return;
  await FeedImportQueueItem.deleteMany({ source: { $in: sourceIds } });
};
