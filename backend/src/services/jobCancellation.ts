/**
 * Stopping a feed's background work when the feed is deleted: the job's
 * signal is aborted, and the work checks it between requests.
 */

export const JOB_CANCELLED_CODE = 'FEED_JOB_CANCELLED';

export class JobCancelledError extends Error {
  readonly code = JOB_CANCELLED_CODE;
  constructor() {
    super('Stopped: the feed was deleted');
    this.name = 'JobCancelledError';
  }
}

export const isJobCancelled = (err: unknown): boolean =>
  (err as { code?: unknown } | undefined)?.code === JOB_CANCELLED_CODE;

/** Throw when the job was cancelled — call before each request or listing. */
export const throwIfCancelled = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new JobCancelledError();
};
