import ListingSource, { type IListingSource } from '../models/ListingSource';
import Property from '../models/Property';
import DeferredListing from '../models/DeferredListing';
import { getAdapter } from './listingAdapters';
import { normalize } from './listingNormalizerService';
import { countPending, queueForReview } from './importReviewService';
import {
  emitPropertyCreated,
  emitPropertyUpdated,
  emitListingIngestProgress,
  type ListingIngestProgress,
} from '../sockets/propertySocket';
import { cronLogger } from '../utils/logger';
import type { RawListing } from './listingAdapters/types';
import { isJobCancelled, throwIfCancelled } from './jobCancellation';
import { typeSafeUpdate } from '../config/typeAttributes';

export interface IngestStats {
  sourceSlug: string;
  fetched: number;
  imported: number;
  updated: number;
  failed: number;
  deferred: number;
  errors: string[];
  durationMs: number;
  /** Count of imported properties that are missing address, city, or price. */
  incompleteCount?: number;
  /**
   * True for user-owned feeds: nothing was published, `imported`/`updated`
   * count listings sent to the owner's review queue instead.
   */
  reviewMode?: boolean;
  /** Owner's total pending review queue after this run (review mode only). */
  pendingReview?: number;
}

interface RunOptions {
  /** Hard cap on listings per source per run (defaults to 500). */
  limit?: number;
  /** Set true to ignore the source's lastSuccessAt and re-fetch everything. */
  fullRefresh?: boolean;
  /** When set, treat this as a deferred-listing replay and skip limit checks
   *  for fetching (we already have the raw payload). */
  preFetched?: RawListing[];
  /** Called with every progress update (the same ones sent over the socket). */
  onProgress?: (progress: IngestProgress) => void;
  /** Aborted when the feed is deleted: stop before the next listing, saving nothing more. */
  signal?: AbortSignal;
}

export type IngestProgress = ListingIngestProgress;

const log = cronLogger;

/**
 * Run a single ListingSource end-to-end: adapter → normalize → upsert by
 * `(source, sourceListingId)`. Errors are caught per-listing so a single
 * malformed item doesn't abort the entire run.
 *
 * A user's own feed publishes nothing here: each listing takes its place from
 * their plan when they publish it from the review queue.
 */
export const runSource = async (
  source: IListingSource,
  options: RunOptions = {}
): Promise<IngestStats> => {
  const start = Date.now();
  const stats: IngestStats = {
    sourceSlug: source.slug,
    fetched: 0,
    imported: 0,
    updated: 0,
    failed: 0,
    deferred: 0,
    errors: [],
    durationMs: 0,
  };
  // Listings from a user's own feed are parsed heuristically and are often
  // wrong, so they go to the owner's review queue instead of going live.
  // System (admin) sources keep publishing directly.
  // Progress goes to the socket and, when the caller watches the run (a
  // background job the page polls), to the caller too.
  const report = (progress: IngestProgress): void => {
    emitListingIngestProgress(String(source._id), progress, source.userId);
    options.onProgress?.(progress);
  };
  const reviewMode = Boolean(source.userId);
  if (reviewMode) stats.reviewMode = true;

  source.lastRunAt = new Date();
  await source.save();

  try {
    // Emit a kick-off event so the frontend dock/modal know the run is alive
    // and can transition out of the "discovering" placeholder state before any
    // actual work has been processed.
    report({
      fetched: 0,
      processed: 0,
      imported: 0,
      updated: 0,
      failed: 0,
      deferred: 0,
    });

    let raws: RawListing[];
    if (options.preFetched) {
      raws = options.preFetched;
    } else {
      const adapter = getAdapter(source);
      const since = options.fullRefresh ? undefined : source.lastSuccessAt;
      const limit = options.limit;
      log.info(
        `[ingest] ${source.slug}: starting (since=${since?.toISOString() ?? 'none'}, limit=${limit ?? 'none'})`
      );
      raws = await adapter.fetchListings(source, {
        since,
        limit,
        signal: options.signal,
        onProgress: (discovered, detailsFetched) => {
          report({
            fetched: discovered,
            processed: detailsFetched,
            imported: 0,
            updated: 0,
            failed: 0,
            deferred: 0,
          });
        },
      });
    }
    stats.fetched = raws.length;

    // Tell the frontend how many items we found so the progress bar can
    // show "0 of N processed" instead of indefinitely hanging at 0/0.
    report({
      fetched: stats.fetched,
      processed: 0,
      imported: 0,
      updated: 0,
      failed: 0,
      deferred: 0,
    });

    // Feed images are fetched live from the source site when a visitor views
    // them — never stored in storage. Re-hosting a source
    // (adapterConfig.rehostImages = true) is honoured only when the deployment
    // explicitly allows it with ALLOW_EXTERNAL_IMAGE_REHOST=true, so a stray
    // flag on one source can't quietly fill the media account.
    const rehostImages =
      process.env.ALLOW_EXTERNAL_IMAGE_REHOST === 'true' &&
      (source.adapterConfig as Record<string, unknown> | undefined)?.rehostImages === true;
    const emitNew =
      (source.adapterConfig as Record<string, unknown> | undefined)?.emitNewListingEvents === true;

    for (let i = 0; i < raws.length; i++) {
      throwIfCancelled(options.signal);
      const raw = raws[i];
      try {
        if (reviewMode) {
          const normalized = await normalize(raw, source, { rehostImages });
          const outcome = await queueForReview(source, raw.id, normalized);
          if (outcome === 'queuedNew') stats.imported++;
          else if (outcome === 'queuedUpdate') stats.updated++;
          // A replayed deferred item now lives in the review queue instead.
          await DeferredListing.deleteOne({
            source: source._id,
            sourceListingId: raw.id,
          }).catch(() => undefined);
          report({
            fetched: stats.fetched,
            processed: i + 1,
            imported: stats.imported,
            updated: stats.updated,
            failed: stats.failed,
            deferred: stats.deferred,
            currentItem: {
              id: raw.id,
              title: (raw.raw as Record<string, unknown>)?.title as string | undefined,
              url: raw.url,
            },
          });
          continue;
        }

        const existing = await Property.findOne({
          source: source.slug,
          sourceListingId: raw.id,
        }).select('_id');
        const wasInsert = !existing;

        const normalized = await normalize(raw, source, { rehostImages });
        const property = await Property.findOneAndUpdate(
          { source: source.slug, sourceListingId: raw.id },
          {
            // A listing re-imported under another type (a garage once filed
            // as 'other') loses the old type's rooms, as a saved edit does.
            ...typeSafeUpdate(normalized.propertyType, { ...normalized, sourceFetchedAt: new Date() }),
            $setOnInsert: { createdAt: new Date() },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        if (wasInsert) {
          stats.imported++;
          if (emitNew && property) emitPropertyCreated(property.toObject());
          // If this raw item had a deferred copy from a previous run, drop it
          await DeferredListing.deleteOne({
            source: source._id,
            sourceListingId: raw.id,
          }).catch(() => undefined);
        } else {
          stats.updated++;
          if (property) emitPropertyUpdated(String(property._id), property.toObject());
        }
      } catch (err) {
        stats.failed++;
        const msg = (err as Error).message;
        stats.errors.push(`${raw.id}: ${msg}`);
        log.info(`[ingest] ${source.slug}: failed listing ${raw.id} — ${msg}`);
      }

      report({
        fetched: stats.fetched,
        processed: i + 1,
        imported: stats.imported,
        updated: stats.updated,
        failed: stats.failed,
        deferred: stats.deferred,
        currentItem: {
          id: raw.id,
          title: (raw.raw as Record<string, unknown>)?.title as string | undefined,
          url: raw.url,
        },
      });
    }

    // In review mode `listingsImported` is bumped as the owner publishes drafts.
    if (!reviewMode) {
      source.listingsImported += stats.imported;
      source.listingsUpdated += stats.updated;
    }
    source.listingsFailed += stats.failed;
    // Only mark a clean success when something was actually imported/updated.
    // A run that fetched 0 items (e.g. blocked by the site) should not reset lastSuccessAt.
    const processedOk = reviewMode
      ? stats.fetched > 0 && stats.failed < stats.fetched
      : stats.imported > 0 || stats.updated > 0;
    if (processedOk) {
      source.lastSuccessAt = new Date();
      source.lastErrorMessage = undefined;
      source.lastErrorCode = undefined;
    }
    await source.save();

    if (reviewMode && source.userId) {
      try {
        stats.pendingReview = (await countPending(source.userId)).total;
      } catch { /* non-critical */ }
    }

    // Calculate how many of this source's properties are still missing key fields.
    // Drives the "some listings need attention" UI in the progress modal.
    if (stats.imported > 0 && !reviewMode) {
      try {
        stats.incompleteCount = await Property.countDocuments({
          source: source.slug,
          $or: [
            { address: { $in: [null, undefined, ''] } },
            { city: { $in: [null, undefined, ''] } },
            { price: { $in: [null, undefined, 0] } },
          ],
        });
      } catch { /* non-critical — UI gracefully handles missing value */ }
    }
  } catch (err) {
    // The feed was deleted: it has no record left to update.
    if (isJobCancelled(err)) throw err;
    const msg = (err as Error).message;
    const code = (err as { code?: unknown }).code;
    stats.errors.push(`source: ${msg}`);
    source.lastErrorMessage = msg;
    source.lastErrorCode = typeof code === 'string' ? code : undefined;
    await source.save();
    log.info(`[ingest] ${source.slug}: source-level failure — ${msg}`);
  }

  stats.durationMs = Date.now() - start;
  log.info(
    `[ingest] ${source.slug}: done — fetched=${stats.fetched} imported=${stats.imported} updated=${stats.updated} deferred=${stats.deferred} failed=${stats.failed} (${stats.durationMs}ms)`
  );

  // Final progress event — guarantees the frontend transitions to "done" even
  // when 0 items were fetched (e.g. site blocked us, adapter raised early).
  report({
    fetched: stats.fetched,
    processed: stats.fetched,
    imported: stats.imported,
    updated: stats.updated,
    failed: stats.failed,
    deferred: stats.deferred,
    done: true,
    message: stats.errors.length > 0 ? stats.errors[0] : undefined,
    reviewMode: stats.reviewMode,
    pendingReview: stats.pendingReview,
  });

  return stats;
};

/**
 * Run every enabled `ListingSource` in sequence. Sequential rather than
 * parallel because each adapter applies per-host rate limits and we want
 * predictable error logging per source.
 */
export const runAllEnabledSources = async (options: RunOptions = {}): Promise<IngestStats[]> => {
  const sources = await ListingSource.find({ enabled: true });
  log.info(`[ingest] running ${sources.length} enabled source(s)`);
  const results: IngestStats[] = [];
  for (const source of sources) {
    results.push(await runSource(source, options));
  }
  return results;
};

/**
 * Replay listings that were deferred in earlier runs and whose `scheduledFor`
 * timestamp is now in the past (typically meaning a new month started and the
 * user's monthly counter has reset). Called from the cron job at a safe
 * interval (e.g. once per hour on the 1st of the month).
 */
export const replayDeferredListings = async (): Promise<{ replayed: number; remaining: number }> => {
  const due = await DeferredListing.find({ scheduledFor: { $lte: new Date() } }).limit(2000);
  if (due.length === 0) return { replayed: 0, remaining: 0 };

  // Group by source so we can run normalize+upsert with the correct source config
  const bySource = new Map<string, typeof due>();
  for (const d of due) {
    const key = String(d.source);
    const arr = bySource.get(key) ?? [];
    arr.push(d);
    bySource.set(key, arr);
  }

  let replayed = 0;
  for (const [sourceId, items] of bySource) {
    const source = await ListingSource.findById(sourceId);
    if (!source) {
      // Orphan deferred records — clean them up.
      await DeferredListing.deleteMany({ source: sourceId });
      continue;
    }
    const raws: RawListing[] = items.map((d) => ({
      id: d.rawId,
      url: d.rawUrl,
      raw: d.rawPayload,
    }));
    const stats = await runSource(source, { preFetched: raws });
    replayed += stats.imported;
    // Drop deferred records that just got imported; leave any that re-deferred.
    if (stats.imported > 0) {
      const importedIds = new Set<string>();
      // We can't know exactly which got imported; only drop ones that are now Property docs.
      const props = await Property.find({
        source: source.slug,
        sourceListingId: { $in: items.map((d) => d.rawId) },
      })
        .select('sourceListingId')
        .lean();
      for (const p of props) importedIds.add(p.sourceListingId as unknown as string);
      if (importedIds.size > 0) {
        await DeferredListing.deleteMany({
          source: source._id,
          sourceListingId: { $in: Array.from(importedIds) },
        });
      }
    }
  }

  const remaining = await DeferredListing.countDocuments({ scheduledFor: { $lte: new Date() } });
  return { replayed, remaining };
};
