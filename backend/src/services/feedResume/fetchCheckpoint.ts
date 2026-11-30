import ListingSource, { type IListingSource } from '../../models/ListingSource';
import type { PageCache } from '../listingAdapters/types';
import { clearPageCache, pageCacheFor } from './pageCache';

export interface FetchPlanRecord {
  limit?: number;
  newOnly?: boolean;
}

export interface FetchCheckpoint {
  /** The previous fetch didn't finish: the pages it read are reused. */
  resumed: boolean;
  pageCache: PageCache;
  /** Record how far the fetch is (written at most every few seconds; resolves once written). */
  progress: (found: number, read: number) => Promise<void>;
  finish: (outcome: { ok: true } | { ok: false; error: string }) => Promise<void>;
}

const PROGRESS_EVERY_MS = 3_000;

/** A fetch continues the previous one when that one never finished. */
export const continuesPrevious = (last: IListingSource['lastFetch']): boolean =>
  Boolean(last && last.status !== 'done');

/**
 * Start a fetch for review. When the previous fetch was cut off, the listing
 * pages it read are kept and reused, so this one continues where it stopped;
 * after a finished fetch, it starts fresh.
 */
export const beginFetch = async (
  source: IListingSource,
  plan: FetchPlanRecord,
  signal?: AbortSignal
): Promise<FetchCheckpoint> => {
  const resumed = continuesPrevious(source.lastFetch);
  if (!resumed) await clearPageCache(source._id).catch(() => undefined);

  const now = new Date();
  const write = async (set: Record<string, unknown>): Promise<void> => {
    await ListingSource.updateOne({ _id: source._id }, { $set: set }).catch(() => undefined);
  };
  await write({
    lastFetch: { status: 'running', limit: plan.limit, newOnly: plan.newOnly, found: 0, read: 0, startedAt: now, updatedAt: now },
  });

  let lastWrite = 0;
  let latest = { found: 0, read: 0 };
  return {
    resumed,
    pageCache: pageCacheFor(source._id, signal),
    progress: (found, read) => {
      latest = { found: Math.max(latest.found, found), read };
      if (Date.now() - lastWrite < PROGRESS_EVERY_MS) return Promise.resolve();
      lastWrite = Date.now();
      return write({ 'lastFetch.found': latest.found, 'lastFetch.read': latest.read, 'lastFetch.updatedAt': new Date() });
    },
    finish: async (outcome) => {
      await write({
        'lastFetch.status': outcome.ok ? 'done' : 'failed',
        'lastFetch.found': latest.found,
        'lastFetch.read': latest.read,
        'lastFetch.updatedAt': new Date(),
        ...(outcome.ok ? {} : { 'lastFetch.error': outcome.error }),
      });
    },
  };
};
