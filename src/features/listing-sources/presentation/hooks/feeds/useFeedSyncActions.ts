import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { feedErrorText } from '../../../domain/feedErrorText';
import {
  listMyListingSources,
  runMyListingSource,
  type FetchPlan,
  type IngestStats,
  type ListingSource,
} from '../../../data/listingSourceApi';
import { useListingIngestProgressContext } from '../../context/ListingIngestProgressContext';

interface Deps {
  sources: ListingSource[];
  setSources: (sources: ListingSource[]) => void;
  setError: (message: string | null) => void;
  /** Re-read the list without a loading state. */
  reloadQuietly: () => Promise<void>;
}

/** Fetching a feed for review, importing it, or running it directly, through the app-wide progress context. */
export const useFeedSyncActions = ({ sources, setSources, setError, reloadQuietly }: Deps) => {
  const { t } = useTranslation(['listingFeeds']);
  const [localRunningIds, setLocalRunningIds] = useState<Set<string>>(new Set());
  const [lastRun, setLastRun] = useState<Record<string, IngestStats>>({});
  const {
    sessions,
    registerSync,
    markDone,
    failSession,
    pendingPreview,
    fetchingPreviews,
    startPreview,
    confirmPreview,
    cancelPreview,
    stopPreview,
    resumeImport: resumeImportInContext,
    onImportConfirmed,
  } = useListingIngestProgressContext();
  const previewingIds = useMemo(
    () => new Set(fetchingPreviews.keys()),
    [fetchingPreviews]
  );
  // A source is "running" if it's in our local set (direct runFeed) or has an
  // in-flight sync session in the context (confirm-import path or another tab).
  const runningIds = useMemo(() => {
    const merged = new Set(localRunningIds);
    for (const s of sessions.values()) {
      if (!s.isDone) merged.add(s.sourceId);
    }
    return merged;
  }, [localRunningIds, sessions]);

  // When an import ends — done or failed — the "continue" offers on the rows change.
  const finishedImportsKey = useMemo(
    () => Array.from(sessions.values()).filter((s) => s.isDone).map((s) => `${s.sourceId}:${s.jobId ?? ''}`).join('|'),
    [sessions]
  );
  useEffect(() => {
    if (finishedImportsKey) void reloadQuietly();
  }, [finishedImportsKey, reloadQuietly]);

  /**
   * Fire-and-forget direct sync (bypasses review). Kept for backwards compat
   * and for future "force sync" scenarios where review is skipped intentionally.
   */
  const runFeed = useCallback((id: string): void => {
    const source = sources.find((s) => s.id === id);
    if (!source) return;

    setLocalRunningIds((prev) => new Set(prev).add(id));
    setError(null);
    registerSync(id, source.name);

    void (async () => {
      try {
        const stats = await runMyListingSource(id);
        setLastRun((prev) => ({ ...prev, [id]: stats }));
        try {
          setSources(await listMyListingSources());
        } catch { /* listing refresh failure shouldn't surface as a sync error */ }
      } catch (e) {
        const msg = (e as Error).message || 'Sync failed';
        setError(msg);
        failSession(id, msg);
      } finally {
        // The session (updated by socket events) is now the authoritative
        // source for "done" state. Only remove from localRunningIds — the
        // session's isDone flag drives the final transition in runningIds.
        setLocalRunningIds((prev) => {
          const n = new Set(prev);
          n.delete(id);
          return n;
        });
        // Ensure the session is marked done in case the final socket event
        // raced with (or arrived before) the HTTP response. The session's
        // isDone flag is already set by the socket handler if it arrived
        // first — calling markDone again is a safe no-op when already done.
        markDone(id);
      }
    })();
  }, [sources, registerSync, markDone, failSession, setError, setSources]);

  /**
   * Fetch listings from the source and open the review modal so the user can
   * choose which ones to import. Does NOT save anything until confirmFeed().
   *
   * State (in-flight set, preview result) lives in the context provider, so
   * the dock and modal can be rendered at the app root and stay visible
   * across navigations.
   */
  const previewFeed = useCallback((id: string, plan?: FetchPlan): void => {
    const source = sources.find((s) => s.id === id);
    if (!source) return;
    setError(null);
    void startPreview(id, source.name, plan)
      .catch((e: Error & { code?: unknown }) => {
        // Deleted or stopped (e.g. from another tab) while fetching: not an error to show.
        if (e.code === 'FEED_JOB_CANCELLED' || e.code === 'FEED_FETCH_STOPPED') return;
        setError(feedErrorText(t, { message: e.message || t('listingFeeds:preview.failed', { defaultValue: 'Fetching the listings failed.' }), code: e.code }));
      })
      // How far the fetch got is kept on the server; show the row's new state.
      .finally(() => void reloadQuietly());
  }, [sources, startPreview, t, reloadQuietly, setError]);

  const stopPreviewFeed = useCallback((id: string): void => {
    setError(null);
    void stopPreview(id).catch(() => {
      setError(t('listingFeeds:preview.stopFailed', { defaultValue: "Couldn't stop the fetch — it is still running. Try again." }));
    });
  }, [stopPreview, t, setError]);

  const resumeImport = useCallback((id: string): void => {
    const source = sources.find((s) => s.id === id);
    if (source) resumeImportInContext(id, source.name);
  }, [sources, resumeImportInContext]);

  /**
   * Import the listings the user approved. Delegates to the context so the
   * dock can react to the same state. We refresh our local source list when
   * the import completes via `onImportConfirmed`.
   */
  const confirmFeed = useCallback((approvedIds: string[]): void => {
    confirmPreview(approvedIds);
  }, [confirmPreview]);

  // Refresh the local source list (lastRun stats, counters) whenever an
  // import confirmed elsewhere in the app — so this page stays in sync even
  // if the user triggered the import from a different surface.
  useEffect(() => {
    return onImportConfirmed(() => void reloadQuietly());
  }, [onImportConfirmed, reloadQuietly]);

  /** Forget the last direct run of a feed (its imports were cleared). */
  const forgetLastRun = useCallback((id: string) => {
    setLastRun((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  return {
    runningIds, previewingIds, fetchingPreviews, lastRun, pendingPreview,
    runFeed, previewFeed, stopPreviewFeed, resumeImport, confirmFeed, cancelPreview, forgetLastRun,
  };
};
