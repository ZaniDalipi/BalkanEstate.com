import { useCallback, useEffect, useState } from 'react';
import {
  type FetchPlan,
  type IngestStats,
  type ListingSource,
  bulkDeleteMyListingSources,
  clearMyListingSourceImports,
  deleteMyListingSource,
  listMyListingSources,
  updateMyListingSource,
} from '../../data/listingSourceApi';
import {
  type FetchingPreview,
  type PendingPreview,
  useListingIngestProgressContext,
} from '../context/ListingIngestProgressContext';
import { useBusyIds } from './feeds/useBusyIds';
import { useFeedSelection } from './feeds/useFeedSelection';
import { useFeedSyncActions } from './feeds/useFeedSyncActions';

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

/** The owner's feeds page: the list, row actions, bulk selection and the fetch / import flows. */
export const useListingFeeds = (): UseListingFeedsReturn => {
  const [sources, setSources] = useState<ListingSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { ids: deletingIds, start: startDeleting, finish: finishDeleting } = useBusyIds();
  const { ids: togglingIds, start: startToggling, finish: finishToggling } = useBusyIds();
  const { ids: clearingIds, start: startClearing, finish: finishClearing } = useBusyIds();
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const { forgetSource } = useListingIngestProgressContext();
  const selection = useFeedSelection(sources);
  const { selectedIds, clearSelection } = selection;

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

  const sync = useFeedSyncActions({ sources, setSources, setError, reloadQuietly });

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
    startDeleting(id);
    setError(null);
    try {
      await deleteMyListingSource(id);
      // The server stopped its fetch and import; stop showing them.
      forgetSource(id);
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      finishDeleting(id);
    }
  }, [forgetSource, startDeleting, finishDeleting]);

  const toggleEnabled = useCallback(async (source: ListingSource) => {
    startToggling(source.id);
    setError(null);
    try {
      const updated = await updateMyListingSource(source.id, { enabled: !source.enabled });
      setSources((prev) => prev.map((s) => (s.id === source.id ? updated : s)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      finishToggling(source.id);
    }
  }, [startToggling, finishToggling]);

  const { forgetLastRun } = sync;
  const clearImports = useCallback(async (id: string) => {
    startClearing(id);
    setError(null);
    try {
      const { source } = await clearMyListingSourceImports(id);
      setSources((prev) => prev.map((s) => (s.id === source.id ? source : s)));
      forgetLastRun(id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      finishClearing(id);
    }
  }, [startClearing, finishClearing, forgetLastRun]);

  const bulkDeleteSelected = useCallback(async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setBulkDeleting(true);
    setError(null);
    try {
      await bulkDeleteMyListingSources(ids);
      ids.forEach(forgetSource);
      setSources((prev) => prev.filter((s) => !selectedIds.has(s.id)));
      clearSelection();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBulkDeleting(false);
    }
  }, [selectedIds, forgetSource, clearSelection]);

  const clearError = useCallback(() => setError(null), []);

  return {
    sources,
    loading,
    error,
    runningIds: sync.runningIds,
    previewingIds: sync.previewingIds,
    fetchingPreviews: sync.fetchingPreviews,
    deletingIds,
    togglingIds,
    clearingIds,
    lastRun: sync.lastRun,
    pendingPreview: sync.pendingPreview,
    confirmingPreview: false as const,
    selectedIds,
    isAllSelected: selection.isAllSelected,
    isSomeSelected: selection.isSomeSelected,
    bulkDeleting,
    refresh,
    deleteFeed,
    runFeed: sync.runFeed,
    previewFeed: sync.previewFeed,
    stopPreviewFeed: sync.stopPreviewFeed,
    resumeImport: sync.resumeImport,
    confirmFeed: sync.confirmFeed,
    cancelPreview: sync.cancelPreview,
    toggleEnabled,
    clearImports,
    upsertFeed,
    toggleSelected: selection.toggleSelected,
    selectAll: selection.selectAll,
    clearSelection,
    bulkDeleteSelected,
    clearError,
  };
};
