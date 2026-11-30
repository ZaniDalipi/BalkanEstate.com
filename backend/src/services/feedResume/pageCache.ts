import FeedPageCache from '../../models/FeedPageCache';
import type { PageCache } from '../listingAdapters/types';
import { gunzipText, gzipText } from './gzipJson';

/**
 * The listing pages already read for this source. Best effort: a cache that
 * can't be read or written only means the page is fetched again.
 */
export const pageCacheFor = (sourceId: unknown, signal?: AbortSignal): PageCache => ({
  get: async (url) => {
    try {
      const hit = await FeedPageCache.findOne({ source: sourceId, url }).select('html').lean();
      return hit?.html ? gunzipText(hit.html) : undefined;
    } catch {
      return undefined;
    }
  },
  put: async (url, html) => {
    // The feed was deleted while this page loaded: don't keep it.
    if (signal?.aborted) return;
    try {
      await FeedPageCache.updateOne(
        { source: sourceId, url },
        { $set: { html: gzipText(html), fetchedAt: new Date() } },
        { upsert: true }
      );
    } catch {
      // Not kept — a later fetch reads the page again.
    }
  },
});

/** Forget the pages read for this source (a finished fetch starts fresh next time). */
export const clearPageCache = async (sourceId: unknown): Promise<void> => {
  await FeedPageCache.deleteMany({ source: sourceId });
};

/** Forget the pages read for these sources (deleted or cleared feeds). */
export const clearPageCaches = async (sourceIds: unknown[]): Promise<void> => {
  if (sourceIds.length === 0) return;
  await FeedPageCache.deleteMany({ source: { $in: sourceIds } });
};
