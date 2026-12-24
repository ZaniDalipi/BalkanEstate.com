import type { IListingSource } from '../infrastructure/models/ListingSource';
import { createJobStore, type JobRecord } from '../../../infrastructure/jobs/backgroundJobs';
import type { FetchOptions } from '../infrastructure/adapters/types';
import { beginFetch } from '../infrastructure/feedResume/fetchCheckpoint';
import { rememberFetched } from '../infrastructure/feedResume/fetchedListings';
import { cancelReasonOf, isJobCancelled } from '../../../infrastructure/jobs/jobCancellation';
import { previewSource, type PreviewPlan, type PreviewResult } from './listingPreviewService';

/**
 * Fetching a whole feed (every catalogue page, then every listing's page at a
 * polite pace) takes minutes, so a preview runs as a background job: the
 * client starts it, then polls it for "N found / X of N read" until the
 * listings are ready for review.
 */

interface PreviewCounts {
  /** Listings found so far on the source's catalogue pages. */
  found: number;
  /** Listing pages read so far (each listing's details). */
  detailsFetched: number;
}

interface JobBase extends PreviewCounts {
  jobId: string;
  sourceId: string;
  startedAt: number;
}

export type PreviewJob =
  | (JobBase & { status: 'running' })
  | (JobBase & { status: 'done'; result: PreviewResult })
  | (JobBase & { status: 'failed'; error: string; errorCode?: string });

const store = createJobStore<PreviewCounts, PreviewResult>(() => ({ found: 0, detailsFetched: 0 }));

const toPublic = (job: JobRecord<PreviewCounts, PreviewResult>): PreviewJob => {
  const base: JobBase = { jobId: job.jobId, sourceId: job.sourceId, startedAt: job.startedAt, ...job.progress };
  if (job.status === 'done') return { ...base, status: 'done', result: job.result, found: Math.max(base.found, job.result.fetched) };
  if (job.status === 'failed') return { ...base, status: 'failed', error: job.error, errorCode: job.errorCode };
  return { ...base, status: 'running' };
};

export type PreviewRunner = (
  source: IListingSource,
  plan: PreviewPlan,
  onProgress: NonNullable<FetchOptions['onProgress']>,
  signal?: AbortSignal
) => Promise<PreviewResult>;

/**
 * The fetch, recorded on the source as it goes: when it is cut off (server
 * restart, error), the next fetch reuses the listing pages this one read.
 */
export const previewWithCheckpoint: PreviewRunner = async (source, plan, onProgress, signal) => {
  const checkpoint = await beginFetch(source, plan, signal);
  try {
    const result = await previewSource(
      source,
      plan,
      (found, read) => {
        void checkpoint.progress(found, read);
        onProgress(found, read);
      },
      checkpoint.pageCache,
      signal
    );
    await checkpoint.finish({ ok: true });
    // The next "skip listings I already have" batch continues after these.
    await rememberFetched(source._id, result.items).catch(() => undefined);
    return result;
  } catch (err) {
    // Deleted: the feed is gone, nothing to record. Stopped by its owner: record
    // how far it got, so the feed offers to continue from there.
    if (isJobCancelled(err) && cancelReasonOf(signal) === 'deleted') throw err;
    await checkpoint.finish({ ok: false, error: (err as Error)?.message || 'The fetch failed' });
    throw err;
  }
};

/** Stop the fetch running for this source (its feed was deleted). */
export const cancelPreviewJobs = (sourceId: string): number => store.cancel(sourceId);

/** Its owner stopped the fetch: what it read is kept, and the feed offers to continue it. */
export const stopPreviewJobs = (sourceId: string): number => store.cancel(sourceId, 'stopped');

/** A fetch is running for this source on this server. */
export const isPreviewRunning = (sourceId: string): boolean => store.isRunning(sourceId);

/** Start a preview of `source` for its owner, or return the one already running for it. */
export const startPreviewJob = (
  source: IListingSource,
  userId: string,
  plan: PreviewPlan,
  run: PreviewRunner = previewWithCheckpoint
): PreviewJob =>
  toPublic(
    store.start(String(source._id), userId, (update, signal) =>
      run(source, plan, (found, detailsFetched) =>
        update((p) => ({ found: Math.max(p.found, found), detailsFetched })),
        signal
      )
    )
  );

/** The job, if it exists and belongs to this user and source. */
export const getPreviewJob = (jobId: string, userId: string, sourceId: string): PreviewJob | undefined => {
  const job = store.get(jobId, userId, sourceId);
  return job ? toPublic(job) : undefined;
};
