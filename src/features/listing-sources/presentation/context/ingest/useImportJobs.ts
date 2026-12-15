import { useCallback, useMemo, useRef, useState } from 'react';
import {
  confirmMyListingSourceImport,
  getMyListingSourceImportJob,
  resumeMyListingSourceImport,
  type ImportJob,
} from '../../../data/listingSourceApi';
import { listingFeedKeys } from '../../../data/listingSourcesKeys';
import type { PendingPreview, SyncSession } from '../../../domain/ingestProgress';
import { sessionFromImportJob } from '../../../domain/importJobSession';
import { useJobPolling, type JobWatch } from '../../hooks/useJobPolling';
import type { SyncSessions } from './useSyncSessions';

interface Deps {
  sessions: SyncSessions;
  pendingPreview: PendingPreview | null;
  closePreview: () => void;
}

/**
 * Importing approved listings: the server job is polled into the feed's sync
 * session; pages can subscribe to "import finished".
 */
export const useImportJobs = ({ sessions: syncSessions, pendingPreview, closePreview }: Deps) => {
  const { sessions, registerSync, updateSession, markDone, failSession } = syncSessions;
  const [importHandlers] = useState<Set<(sourceId: string) => void>>(() => new Set());

  /** Every new state of an import job, from polling. */
  const finishedImports = useRef(new Set<string>());
  const applyImportJob = useCallback(
    (sourceId: string, job: ImportJob) => {
      updateSession(sourceId, (existing) =>
        existing.jobId && existing.jobId !== job.jobId ? existing : sessionFromImportJob(existing, job));
      if (job.status === 'done' && !finishedImports.current.has(job.jobId)) {
        finishedImports.current.add(job.jobId);
        for (const handler of importHandlers) handler(sourceId);
      }
    },
    [importHandlers, updateSession]
  );

  const importWatches = useMemo<JobWatch[]>(
    () =>
      Array.from(sessions.values())
        .filter((s): s is SyncSession & { jobId: string } => Boolean(s.jobId) && !s.isDone)
        .map((s) => ({ sourceId: s.sourceId, jobId: s.jobId })),
    [sessions]
  );
  useJobPolling<ImportJob>({
    watches: importWatches,
    queryKey: (w) => listingFeedKeys.importJob(w.sourceId, w.jobId),
    fetchJob: (w) => getMyListingSourceImportJob(w.sourceId, w.jobId),
    onJob: applyImportJob,
    onError: (sourceId, err) => failSession(sourceId, err.message || 'Import failed'),
  });

  const confirmPreview = useCallback(
    (approvedIds: string[]): void => {
      const preview = pendingPreview;
      if (!preview) return;
      const { sourceId, sourceName, previewId } = preview;

      // Register the dock session and close the modal immediately so the user
      // isn't stuck watching a spinner. The import runs on the server as a job;
      // polling it fills the dock card and progress window.
      registerSync(sourceId, sourceName);
      closePreview();

      confirmMyListingSourceImport(sourceId, previewId, approvedIds)
        .then((result) => {
          if (result.job) {
            applyImportJob(sourceId, result.job);
            return;
          }
          // Nothing was approved: the server answered with empty stats.
          updateSession(sourceId, (existing) => ({ ...existing, finalStats: result.stats }));
          markDone(sourceId);
        })
        .catch((err) => {
          failSession(sourceId, (err as Error).message || 'Import failed');
        });
    },
    [pendingPreview, registerSync, closePreview, markDone, failSession, applyImportJob, updateSession]
  );

  const resumeImport = useCallback(
    (sourceId: string, sourceName: string): void => {
      registerSync(sourceId, sourceName);
      resumeMyListingSourceImport(sourceId)
        .then((job) => applyImportJob(sourceId, job))
        .catch((err) => failSession(sourceId, (err as Error).message || 'Import failed'));
    },
    [registerSync, failSession, applyImportJob]
  );

  const onImportConfirmed = useCallback(
    (handler: (sourceId: string) => void): (() => void) => {
      importHandlers.add(handler);
      return () => {
        importHandlers.delete(handler);
      };
    },
    [importHandlers]
  );

  return { confirmPreview, resumeImport, onImportConfirmed };
};
