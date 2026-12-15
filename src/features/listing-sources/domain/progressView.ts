/**
 * What the progress window shows for a feed fetch / import: the counts, how
 * far it got and which phase it is in. Moved out of ListingIngestProgressModal
 * (P3-B7a) unchanged.
 */
import type { ListingIngestProgressEvent, SyncSession } from './ingestProgress';
import type { IngestStats } from './listingSource';

export type ProgressPhase = 'discovering' | 'syncing' | 'finished' | 'error';

export interface ProgressCounts {
  fetched: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  deferred: number;
}

/** The latest event's counts, else the final stats (all fetched counted as processed), else zeros. */
export const progressCounts = (
  current: ListingIngestProgressEvent | null,
  finalStats: IngestStats | undefined,
): ProgressCounts => {
  if (current) return {
    fetched: current.fetched, processed: current.processed,
    imported: current.imported, updated: current.updated,
    failed: current.failed, deferred: current.deferred ?? 0,
  };
  if (finalStats) return {
    fetched: finalStats.fetched, processed: finalStats.fetched,
    imported: finalStats.imported, updated: finalStats.updated,
    failed: finalStats.failed, deferred: finalStats.deferred ?? 0,
  };
  return { fetched: 0, processed: 0, imported: 0, updated: 0, failed: 0, deferred: 0 };
};

/** Processed out of fetched, in whole percent (0 before anything was found, at most 100). */
export const percentDone = (counts: Pick<ProgressCounts, 'fetched' | 'processed'>): number =>
  counts.fetched > 0 ? Math.min(100, Math.round((counts.processed / counts.fetched) * 100)) : 0;

/** Finished with a message and nothing saved is an error; otherwise finished, still discovering, or syncing. */
export const progressPhase = (isDone: boolean, errorMessage: string | undefined, counts: ProgressCounts): ProgressPhase =>
  isDone && errorMessage && counts.imported === 0 && counts.updated === 0
    ? 'error'
    : isDone ? 'finished'
    : counts.fetched === 0 ? 'discovering'
    : 'syncing';

/** The feed's host without "www." for display; '' for a pasted feed (manual://) or a URL that doesn't parse. */
export const feedHost = (baseUrl: string | undefined): string => {
  const sourceUrl = baseUrl?.startsWith('manual://') ? null : baseUrl;
  try { return sourceUrl ? new URL(sourceUrl).hostname.replace(/^www\./, '') : ''; } catch { return ''; }
};

/** A dock card's phase, counts and percentage. Unlike the window, it is an error only when nothing was even found. */
export interface DockState {
  phase: 'discovering' | 'syncing' | 'done' | 'error';
  fetched: number;
  processed: number;
  imported: number;
  updated: number;
  failed: number;
  deferred: number;
  percentage: number;
  errorMessage?: string;
}

export const dockState = (session: SyncSession): DockState => {
  const c = session.current;
  const fetched = c?.fetched ?? 0;
  const processed = c?.processed ?? 0;
  const imported = c?.imported ?? 0;
  const updated = c?.updated ?? 0;
  const failed = c?.failed ?? 0;
  const deferred = c?.deferred ?? 0;
  const percentage = fetched > 0 ? Math.min(100, Math.round((processed / fetched) * 100)) : 0;

  // Error state: done + zero everything + we have a message
  const isFailureWithMessage = Boolean(
    session.isDone && c?.message && fetched === 0 && imported === 0 && updated === 0
  );

  let phase: DockState['phase'];
  if (isFailureWithMessage) phase = 'error';
  else if (session.isDone) phase = 'done';
  else if (fetched === 0) phase = 'discovering';
  else phase = 'syncing';

  return {
    phase, fetched, processed, imported, updated, failed, deferred, percentage,
    errorMessage: c?.message,
  };
};
