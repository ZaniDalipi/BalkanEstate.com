import { useCallback, useMemo, useRef, useState } from 'react';
import {
  getMyListingSourcePreviewJob,
  startMyListingSourcePreview,
  type FetchPlan,
  type PreviewJob,
} from '../../../data/listingSourceApi';
import { listingFeedKeys } from '../../../data/listingSourcesKeys';
import type { FetchingPreview, PendingPreview } from '../../../domain/ingestProgress';
import { useJobPolling, type JobWatch } from '../../hooks/useJobPolling';
import { setEntry, updateEntry } from './mapUpdate';

interface PreviewWaiter {
  sourceName: string;
  newOnly?: boolean;
  resolve: () => void;
  reject: (err: Error) => void;
}

/**
 * Fetching a feed for review: the running fetches (polled server jobs) and the
 * review that opens when one finishes.
 */
export const useFeedPreviews = () => {
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [fetchingPreviews, setFetchingPreviews] = useState<Map<string, FetchingPreview>>(new Map());
  // One pending promise per fetch: startPreview resolves once the review is
  // ready, or rejects with the reason, however long the server takes.
  const waiters = useRef(new Map<string, PreviewWaiter>());

  const stopFetching = useCallback((sourceId: string) => {
    setFetchingPreviews((prev) => updateEntry(prev, sourceId, () => undefined));
  }, []);

  const applyJob = useCallback(
    (sourceId: string, job: PreviewJob) => {
      if (job.status === 'running') {
        setFetchingPreviews((prev) => updateEntry(prev, sourceId, (existing) =>
          existing.jobId === job.jobId && existing.found === job.found && existing.detailsFetched === job.detailsFetched
            ? existing
            : { ...existing, jobId: job.jobId, found: job.found, detailsFetched: job.detailsFetched }));
        return;
      }
      const waiter = waiters.current.get(sourceId);
      if (!waiter) return; // already settled
      waiters.current.delete(sourceId);
      stopFetching(sourceId);
      if (job.status === 'done') {
        setPendingPreview({
          sourceId,
          sourceName: waiter.sourceName,
          previewId: job.result.previewId,
          items: job.result.items,
          newOnly: waiter.newOnly,
        });
        waiter.resolve();
      } else {
        // The code lets the page show a known problem in the user's language.
        waiter.reject(Object.assign(new Error(job.error), { code: job.errorCode }));
      }
    },
    [stopFetching]
  );

  const failFetch = useCallback(
    (sourceId: string, error: Error) => {
      const waiter = waiters.current.get(sourceId);
      waiters.current.delete(sourceId);
      stopFetching(sourceId);
      waiter?.reject(error);
    },
    [stopFetching]
  );

  const previewWatches = useMemo<JobWatch[]>(
    () =>
      Array.from(fetchingPreviews.values())
        .filter((f): f is FetchingPreview & { jobId: string } => Boolean(f.jobId))
        .map((f) => ({ sourceId: f.sourceId, jobId: f.jobId })),
    [fetchingPreviews]
  );
  useJobPolling<PreviewJob>({
    watches: previewWatches,
    queryKey: (w) => listingFeedKeys.previewJob(w.sourceId, w.jobId),
    fetchJob: (w) => getMyListingSourcePreviewJob(w.sourceId, w.jobId),
    onJob: applyJob,
    onError: failFetch,
  });

  const startPreview = useCallback(
    (sourceId: string, sourceName: string, plan?: FetchPlan): Promise<void> => {
      if (waiters.current.has(sourceId)) return Promise.resolve(); // already fetching
      setFetchingPreviews((prev) =>
        setEntry(prev, sourceId, { sourceId, sourceName, startedAt: Date.now(), found: 0, detailsFetched: 0 }));
      const done = new Promise<void>((resolve, reject) => {
        waiters.current.set(sourceId, { sourceName, newOnly: plan?.newOnly, resolve, reject });
      });
      startMyListingSourcePreview(sourceId, plan)
        .then((job) => {
          setFetchingPreviews((prev) => updateEntry(prev, sourceId, (existing) => ({ ...existing, jobId: job.jobId })));
          applyJob(sourceId, job);
        })
        .catch((err: unknown) => failFetch(sourceId, err instanceof Error ? err : new Error('Failed to fetch listings')));
      return done;
    },
    [applyJob, failFetch]
  );

  const cancelPreview = useCallback(() => {
    setPendingPreview(null);
  }, []);

  /** The feed is gone: settle its fetch quietly (nothing to review any more) and close its review. */
  const forgetPreview = useCallback(
    (sourceId: string): void => {
      const waiter = waiters.current.get(sourceId);
      waiters.current.delete(sourceId);
      waiter?.resolve();
      stopFetching(sourceId);
      setPendingPreview((prev) => (prev?.sourceId === sourceId ? null : prev));
    },
    [stopFetching]
  );

  return { pendingPreview, setPendingPreview, fetchingPreviews, startPreview, cancelPreview, forgetPreview };
};
