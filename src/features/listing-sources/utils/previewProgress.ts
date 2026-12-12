import { skipSummary, type PageSkips } from './pageSkips';

/** Where a feed fetch is, for the progress shown while it runs. */
export type PreviewProgress =
  | { phase: 'starting' }
  | { phase: 'finding'; found: number }
  | { phase: 'reading'; found: number; read: number; percent: number };

/**
 * Counts from the server → what to show: nothing found yet; N listings found
 * on the catalogue pages so far; or X of N listing pages read. Once any
 * listing page was read — even one that was skipped — it is "reading", so a
 * fetch whose pages are all skipped shows "0 of 25", not "25 found".
 */
export const previewProgress = (
  counts: { found?: number; detailsFetched?: number; skipped?: PageSkips } | undefined
): PreviewProgress => {
  const found = Math.max(0, counts?.found ?? 0);
  const read = Math.min(found, Math.max(0, counts?.detailsFetched ?? 0));
  if (found === 0) return { phase: 'starting' };
  if (read === 0 && skipSummary(counts?.skipped).total === 0) return { phase: 'finding', found };
  return { phase: 'reading', found, read, percent: Math.round((read / found) * 100) };
};
