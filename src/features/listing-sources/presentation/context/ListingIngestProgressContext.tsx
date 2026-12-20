import React, { createContext, useCallback, useContext, useMemo } from 'react';
import type { FetchPlan } from '../../data/listingSourceApi';
import type { FetchingPreview, PendingPreview, SyncSession } from '../../domain/ingestProgress';
import { useSyncSessions } from './ingest/useSyncSessions';
import { useFeedPreviews } from './ingest/useFeedPreviews';
import { useImportJobs } from './ingest/useImportJobs';

// The session shapes live in the domain; re-exported for the components that read them.
export type { ListingIngestProgressEvent, ProcessedItem, SyncSession, PendingPreview, FetchingPreview } from '../../domain/ingestProgress';

interface ContextValue {
  sessions: Map<string, SyncSession>;
  registerSync: (sourceId: string, sourceName: string) => void;
  markDone: (sourceId: string) => void;
  failSession: (sourceId: string, errorMessage: string) => void;
  dismissSession: (sourceId: string) => void;
  getSession: (sourceId: string) => SyncSession | undefined;
  // ── Preview state (shared across the whole app) ──────────────────────────
  pendingPreview: PendingPreview | null;
  fetchingPreviews: Map<string, FetchingPreview>;
  /** Kick off a preview fetch. Resolves once the modal is queued or rejects on failure. */
  startPreview: (sourceId: string, sourceName: string, plan?: FetchPlan) => Promise<void>;
  /** Confirm the currently-pending preview. Closes the modal immediately and runs the import in the background via the dock. */
  confirmPreview: (approvedIds: string[]) => void;
  /** Close the modal without importing. */
  cancelPreview: () => void;
  /**
   * Stop a running fetch. Resolves once the server stopped it (the fetch then
   * settles quietly, and the feed offers to continue); rejects when the
   * server could not be told, and the fetch keeps running.
   */
  stopPreview: (sourceId: string) => Promise<void>;
  /** Continue a cut-off import: the approved listings still waiting, shown in the dock like any import. */
  resumeImport: (sourceId: string, sourceName: string) => void;
  /**
   * The feed was deleted (the server stopped its work): drop its fetch,
   * import and review from the page at once, without reporting an error.
   */
  forgetSource: (sourceId: string) => void;
  /** Subscribe to "import confirmed" events so a feature page can refresh its list. */
  onImportConfirmed: (handler: (sourceId: string) => void) => () => void;
}

const ListingIngestProgressContext = createContext<ContextValue | null>(null);

/**
 * App-wide feed activity, so the dock and its windows stay up across pages:
 * sync sessions, feed fetches for review, and imports.
 */
export const ListingIngestProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const syncSessions = useSyncSessions();
  const { sessions, registerSync, markDone, failSession, dismissSession, getSession } = syncSessions;
  const previews = useFeedPreviews();
  const { pendingPreview, setPendingPreview, fetchingPreviews, startPreview, cancelPreview, stopPreview, forgetPreview } = previews;
  const closePreview = useCallback(() => setPendingPreview(null), [setPendingPreview]);
  const { confirmPreview, resumeImport, onImportConfirmed } = useImportJobs({
    sessions: syncSessions, pendingPreview, closePreview,
  });

  const forgetSource = useCallback(
    (sourceId: string): void => {
      forgetPreview(sourceId);
      dismissSession(sourceId);
    },
    [forgetPreview, dismissSession]
  );

  const value = useMemo<ContextValue>(
    () => ({
      sessions,
      registerSync,
      markDone,
      failSession,
      dismissSession,
      getSession,
      pendingPreview,
      fetchingPreviews,
      startPreview,
      confirmPreview,
      cancelPreview,
      stopPreview,
      resumeImport,
      forgetSource,
      onImportConfirmed,
    }),
    [
      sessions,
      registerSync,
      markDone,
      failSession,
      dismissSession,
      getSession,
      pendingPreview,
      fetchingPreviews,
      startPreview,
      confirmPreview,
      cancelPreview,
      stopPreview,
      resumeImport,
      forgetSource,
      onImportConfirmed,
    ]
  );

  return (
    <ListingIngestProgressContext.Provider value={value}>
      {children}
    </ListingIngestProgressContext.Provider>
  );
};

export const useListingIngestProgressContext = (): ContextValue => {
  const ctx = useContext(ListingIngestProgressContext);
  if (!ctx) {
    throw new Error('useListingIngestProgressContext must be used within ListingIngestProgressProvider');
  }
  return ctx;
};

/** Convenience hook for a single source's session. */
export const useSyncSession = (sourceId?: string): SyncSession | undefined => {
  const { sessions } = useListingIngestProgressContext();
  return sourceId ? sessions.get(sourceId) : undefined;
};
