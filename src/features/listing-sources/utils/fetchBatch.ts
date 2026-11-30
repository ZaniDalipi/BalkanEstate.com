import type { FetchPlan } from '../api/listingSourceApi';

/** Batch sizes offered next to "Sync now"; unset = the whole feed. */
export const BATCH_SIZES = [25, 50, 100, 250, 500] as const;

export const DEFAULT_FETCH_PLAN: FetchPlan = {};

/** The `<select>` value for a plan: a batch size, or "all". */
export const batchChoice = (plan: FetchPlan): string => (plan.limit ? String(plan.limit) : 'all');

/**
 * The plan after picking a batch size. Picking a batch also turns on "skip
 * listings I already have", so the same choice next time brings the next
 * batch; back to "all" keeps whatever the user set.
 */
export const withBatchChoice = (plan: FetchPlan, choice: string): FetchPlan => {
  const size = Number(choice);
  if (choice === 'all' || !Number.isInteger(size) || size < 1) return { newOnly: plan.newOnly };
  return { limit: size, newOnly: plan.limit ? plan.newOnly : true };
};
