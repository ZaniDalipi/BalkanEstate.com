import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { feedErrorText } from '../utils/feedErrorText';
import {
  type FetchPlan,
  type IngestStats,
  type ListingSource,
  bulkDeleteMyListingSources,
  clearMyListingSourceImports,
  deleteMyListingSource,
  listMyListingSources,
  runMyListingSource,
  updateMyListingSource,
} from '../api/listingSourceApi';
import {
  type PendingPreview,
  useListingIngestProgressContext,
  type FetchingPreview,
} from '../context/ListingIngestProgressContext';

export type { PendingPreview };

export interface UseListingFeedsReturn {
  // Data
  sources: ListingSource[];
  loading: boolean;
  error: string | null;
  // Per-row operation state
  runningIds: Set<string>;
  previewingIds: Set<string>;
  /** Running fetches by source id, with their found / read counts. */
  fetchingPreviews: Map<string, FetchingPreview>;
  deletingIds: Set<string>;
  togglingIds: Set<string>;
  clearingIds: Set<string>;
  lastRun: Record<string, IngestStats>;
  // Preview state
  pendingPreview: PendingPreview | null;
  confirmingPreview: false;
  // Selection state (for bulk ops)
  selectedIds: Set<string>;
  isAllSelected: boolean;
  isSomeSelected: boolean;
  bulkDeleting: boolean;
  // Single-source actions
  refresh: () => Promise<void>;
  deleteFeed: (id: string) => Promise<void>;
  runFeed: (id: string) => void;
  /** Fetch the feed for review: all of it, or a batch (`plan`). */
  previewFeed: (id: string, plan?: FetchPlan) => void;
  /** Stop the fetch running for this feed; what it read is kept, to continue later. */
  stopPreviewFeed: (id: string) => void;
  /** Continue an import that was cut off (the approved listings still waiting). */
  resumeImport: (id: string) => void;
  confirmFeed: (approvedIds: string[]) => void;
  cancelPreview: () => void;
  toggleEnabled: (source: ListingSource) => Promise<void>;
  clearImports: (id: string) => Promise<void>;
  upsertFeed: (source: ListingSource) => void;
  // Selection actions
  toggleSelected: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  bulkDeleteSelected: () => Promise<void>;
  // Misc
  clearError: () => void;
}

export const useListingFeeds = (): UseListingFeedsReturn => {
  const { t } = useTranslation(['listingFeeds']);
  const [sources, setSources] = useState<ListingSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localRunningIds, setLocalRunningIds] = useState<Set<string>>(new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [clearingIds, setClearingIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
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
    forgetSource,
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

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSources(await listMyListingSources());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  /** Re-read the list without a loading state: counters and what's left to continue. */
  const reloadQuietly = useCallback(async () => {
    try {
      setSources(await listMyListingSources());
    } catch {
      /* refresh failure non-fatal */
    }
  }, []);

  // When an import ends — done or failed — the "continue" offers on the rows change.
  const finishedImportsKey = useMemo(
    () => Array.from(sessions.values()).filter((s) => s.isDone).map((s) => `${s.sourceId}:${s.jobId ?? ''}`).join('|'),
    [sessions]
  );
  useEffect(() => {
    if (finishedImportsKey) void reloadQuietly();
  }, [finishedImportsKey, reloadQuietly]);

  // Prune selection when sources list changes (deleted ids should drop out).
  useEffect(() => {
    setSelectedIds((prev) => {
      const valid = new Set(sources.map((s) => s.id));
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (valid.has(id)) next.add(id);
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [sources]);

  const upsertFeed = useCallback((source: ListingSource) => {
    setSources((prev) => {
      const idx = prev.findIndex((s) => s.id === source.id);
      if (idx === -1) return [source, ...prev];
      const next = [...prev];
      next[idx] = source;
      return next;
    });
  }, []);

  const deleteFeed = useCallback(async (id: string) => {
    setDeletingIds((prev) => new Set(prev).add(id));
    setError(null);
    try {
      await deleteMyListingSource(id);
      // The server stopped its fetch and import; stop showing them.
      forgetSource(id);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeletingIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
    }
  }, [forgetSource]);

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
  }, [sources, registerSync, markDone, failSession]);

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
  }, [sources, startPreview, t, reloadQuietly]);

  const stopPreviewFeed = useCallback((id: string): void => {
    setError(null);
    void stopPreview(id).catch(() => {
      setError(t('listingFeeds:preview.stopFailed', { defaultValue: "Couldn't stop the fetch — it is still running. Try again." }));
    });
  }, [stopPreview, t]);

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

  const toggleEnabled = useCallback(async (source: ListingSource) => {
    setTogglingIds((prev) => new Set(prev).add(source.id));
    setError(null);
    try {
      const updated = await updateMyListingSource(source.id, { enabled: !source.enabled });
      setSources((prev) => prev.map((s) => (s.id === source.id ? updated : s)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTogglingIds((prev) => { const n = new Set(prev); n.delete(source.id); return n; });
    }
  }, []);

  const clearImports = useCallback(async (id: string) => {
    setClearingIds((prev) => new Set(prev).add(id));
    setError(null);
    try {
      const { source } = await clearMyListingSourceImports(id);
      setSources((prev) => prev.map((s) => (s.id === source.id ? source : s)));
      setLastRun((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setClearingIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
    }
  }, []);

  // ── Selection ──────────────────────────────────────────────────────────────

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(sources.map((s) => s.id)));
  }, [sources]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const bulkDeleteSelected = useCallback(async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setBulkDeleting(true);
    setError(null);
    try {
      await bulkDeleteMyListingSources(ids);
      ids.forEach(forgetSource);
      setSources((prev) => prev.filter((s) => !selectedIds.has(s.id)));
      setSelectedIds(new Set());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBulkDeleting(false);
    }
  }, [selectedIds, forgetSource]);

  const clearError = useCallback(() => setError(null), []);

  const isAllSelected = useMemo(
    () => sources.length > 0 && selectedIds.size === sources.length,
    [sources, selectedIds]
  );
  const isSomeSelected = useMemo(
    () => selectedIds.size > 0 && selectedIds.size < sources.length,
    [sources, selectedIds]
  );

  return {
    sources,
    loading,
    error,
    runningIds,
    previewingIds,
    fetchingPreviews,
    deletingIds,
    togglingIds,
    clearingIds,
    lastRun,
    pendingPreview,
    confirmingPreview: false as const,
    selectedIds,
    isAllSelected,
    isSomeSelected,
    bulkDeleting,
    refresh,
    deleteFeed,
    runFeed,
    previewFeed,
    stopPreviewFeed,
    resumeImport,
    confirmFeed,
    cancelPreview,
    toggleEnabled,
    clearImports,
    upsertFeed,
    toggleSelected,
    selectAll,
    clearSelection,
    bulkDeleteSelected,
    clearError,
  };
};
