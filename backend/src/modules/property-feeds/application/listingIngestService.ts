import ListingSource, { type IListingSource } from '../infrastructure/models/ListingSource';
import Property from '../../../models/Property';
import DeferredListing from '../infrastructure/models/DeferredListing';
import { User } from '../../users/models';
import listingLimitService from '../../../services/listingLimitService';
import { getAdapter } from '../infrastructure/adapters';
import { normalize } from './listingNormalizerService';
import { countPending, queueForReview } from './importReviewService';
import {
  emitPropertyCreated,
  emitPropertyUpdated,
  emitListingIngestProgress,
} from '../../../sockets/propertySocket';
import { cronLogger } from '../../../infrastructure/logging/logger';
import type { RawListing } from '../infrastructure/adapters/types';
import { isJobCancelled, throwIfCancelled } from '../../../infrastructure/jobs/jobCancellation';
import { typeSafeUpdate } from '../../../shared/listing/typeAttributes';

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
  monthlyUsage?: {
    monthlyAllowance: number;
    created: number;
    remaining: number;
  };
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

export type IngestProgress = Parameters<typeof emitListingIngestProgress>[1];

const log = cronLogger;

const firstOfNextMonth = (now: Date = new Date()): Date => {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(1);
  d.setUTCHours(0, 1, 0, 0);
  return d;
};

/**
 * Compute how many *new* listings this user is still allowed to create this
 * calendar month. Free tier with no plan returns 0 (we won't import anything
 * for them). When the source has no userId, returns Infinity (system import).
 */
const getRemainingMonthlyCapacity = async (
  source: IListingSource
): Promise<{ remaining: number; allowance: number; created: number }> => {
  if (!source.userId) {
    return { remaining: Number.POSITIVE_INFINITY, allowance: 0, created: 0 };
  }
  try {
    const usage = await listingLimitService.getMonthlyUsage(source.userId.toString());
    return {
      remaining: usage.remaining,
      allowance: usage.monthlyAllowance,
      created: usage.created,
    };
  } catch {
    // If user has no subscription / no plan we cannot import — return 0
    return { remaining: 0, allowance: 0, created: 0 };
  }
};

/**
 * Mirror the counter updates that propertyController applies on a native
 * create so imported listings are properly "registered" against the user:
 * they count toward the active total, the role-specific bucket, and the
 * profile-visible listings count.
 */
const incrementUserCountersForImport = async (userId: unknown): Promise<void> => {
  if (!userId) return;
  try {
    const user = await User.findById(userId).select('role').lean();
    const role = (user as { role?: string } | null)?.role;
    const roleCountField = role === 'agent' ? 'subscription.agentCount' : 'subscription.privateSellerCount';

    await User.updateOne(
      { _id: userId },
      {
        $inc: {
          'subscription.listingsCreatedThisMonth': 1,
          'subscription.activeListingsCount': 1,
          [roleCountField]: 1,
          listingsCount: 1,
          totalListingsCreated: 1,
        },
        $setOnInsert: { 'subscription.monthResetDate': new Date() },
      }
    );
  } catch (err) {
    log.info(`[ingest] failed to increment user counter ${String(userId)}: ${(err as Error).message}`);
  }
};

const persistDeferred = async (
  source: IListingSource,
  raw: RawListing,
  scheduledFor: Date
): Promise<void> => {
  try {
    await DeferredListing.findOneAndUpdate(
      { source: source._id, sourceListingId: raw.id },
      {
        $set: {
          sourceSlug: source.slug,
          userId: source.userId,
          rawId: raw.id,
          rawUrl: raw.url,
          rawPayload: raw.raw,
          scheduledFor,
        },
        $setOnInsert: { deferredAt: new Date() },
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    log.info(
      `[ingest] failed to defer listing ${raw.id} for source ${source.slug}: ${(err as Error).message}`
    );
  }
};

/**
 * Run a single ListingSource end-to-end: adapter → normalize → upsert by
 * `(source, sourceListingId)`. Errors are caught per-listing so a single
 * malformed item doesn't abort the entire run.
 *
 * Respects the owning user's monthly listing limit: items that would be NEW
 * inserts past the limit are saved as `DeferredListing`s and replayed on the
 * 1st of next month.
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
    emitListingIngestProgress(String(source._id), progress);
    options.onProgress?.(progress);
  };
  const reviewMode = Boolean(source.userId);
  if (reviewMode) stats.reviewMode = true;

  source.lastRunAt = new Date();
  await source.save();

  // In review mode the limit is charged when the owner publishes a draft,
  // not when the feed is fetched.
  const capacity = reviewMode
    ? { remaining: Number.POSITIVE_INFINITY, allowance: 0, created: 0 }
    : await getRemainingMonthlyCapacity(source);
  let remaining = capacity.remaining;
  if (capacity.allowance > 0) {
    stats.monthlyUsage = {
      monthlyAllowance: capacity.allowance,
      created: capacity.created,
      remaining: capacity.remaining,
    };
  }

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
        `[ingest] ${source.slug}: starting (since=${since?.toISOString() ?? 'none'}, limit=${limit ?? 'none'}, remaining=${remaining})`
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
    const deferUntil = firstOfNextMonth();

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

        // Limit only applies to genuinely new listings
        if (wasInsert && remaining <= 0) {
          await persistDeferred(source, raw, deferUntil);
          stats.deferred++;
        } else {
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
            if (source.userId) {
              await incrementUserCountersForImport(source.userId);
              remaining--;
            }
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
        monthlyUsage: stats.monthlyUsage
          ? {
              monthlyAllowance: stats.monthlyUsage.monthlyAllowance,
              remaining: Math.max(0, remaining),
            }
          : undefined,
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
    }
    if (stats.deferred > 0) {
      source.lastErrorMessage =
        `Reached monthly limit — ${stats.deferred} listing(s) deferred to ${deferUntil.toISOString().slice(0, 10)}.`;
    } else if (processedOk) {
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
    monthlyUsage: stats.monthlyUsage
      ? {
          monthlyAllowance: stats.monthlyUsage.monthlyAllowance,
          remaining: Math.max(0, stats.monthlyUsage.remaining),
        }
      : undefined,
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
