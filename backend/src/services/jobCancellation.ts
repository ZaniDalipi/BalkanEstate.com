/**
 * Stopping a feed's background work: when the feed is deleted, or when its
 * owner stops a fetch. The job's signal is aborted with the reason, and the
 * work checks it between requests.
 */

/** The feed was deleted: nothing of the job is kept. */
export const JOB_CANCELLED_CODE = 'FEED_JOB_CANCELLED';
/** The owner stopped the fetch: what it read is kept, so it can be continued. */
export const FETCH_STOPPED_CODE = 'FEED_FETCH_STOPPED';

export type CancelReason = 'deleted' | 'stopped';

export class JobCancelledError extends Error {
  readonly code: string;
  readonly reason: CancelReason;
  constructor(reason: CancelReason = 'deleted') {
    super(reason === 'stopped' ? 'Stopped: you stopped this fetch' : 'Stopped: the feed was deleted');
    this.name = 'JobCancelledError';
    this.reason = reason;
    this.code = reason === 'stopped' ? FETCH_STOPPED_CODE : JOB_CANCELLED_CODE;
  }
}

/** The work was cut off on purpose (deleted or stopped), not a failure to report. */
export const isJobCancelled = (err: unknown): boolean => {
  const code = (err as { code?: unknown } | undefined)?.code;
  return code === JOB_CANCELLED_CODE || code === FETCH_STOPPED_CODE;
};

/** Why the signal was aborted: `stopped` when its owner stopped it, else `deleted`. */
export const cancelReasonOf = (signal?: AbortSignal): CancelReason =>
  signal?.reason === 'stopped' ? 'stopped' : 'deleted';

/** Throw when the job was cancelled — call before each request or listing. */
export const throwIfCancelled = (signal?: AbortSignal): void => {
  if (signal?.aborted) throw new JobCancelledError(cancelReasonOf(signal));
};
