import type { ListingSourceLastFetch } from '../../models/ListingSource';

/** What the feeds page offers to continue for one source. */
export interface ResumeState {
  /** The latest fetch didn't finish: what it got to, and the batch it was for. */
  fetch?: {
    status: 'running' | 'interrupted' | 'failed';
    found: number;
    read: number;
    limit?: number;
    newOnly?: boolean;
    error?: string;
  };
  /** Approved listings not imported yet. */
  importQueued: number;
}

/**
 * A fetch recorded as running with no job running on this server was cut
 * off (the server restarted). Queued listings are offered only when no
 * import is running for the source.
 */
export const resumeStateOf = (
  last: ListingSourceLastFetch | undefined,
  live: { fetching: boolean; importing: boolean },
  queued: number
): ResumeState => {
  const importQueued = live.importing ? 0 : queued;
  if (!last || last.status === 'done') return { importQueued };
  const status = last.status === 'failed' ? 'failed' : live.fetching ? 'running' : 'interrupted';
  return {
    fetch: {
      status,
      found: last.found,
      read: last.read,
      ...(last.limit ? { limit: last.limit } : {}),
      ...(last.newOnly ? { newOnly: true } : {}),
      ...(status === 'failed' && last.error ? { error: last.error } : {}),
    },
    importQueued,
  };
};
