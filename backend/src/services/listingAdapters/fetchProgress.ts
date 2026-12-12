/**
 * "Reading listing details: X of N" for a fetch that reads a page per listing.
 *
 * Without a limit, or when the limit covers every candidate, every page is
 * read: N is the candidates and X the pages read. With a smaller limit the
 * fetch stops once it has `limit` listings: N is the limit and X the listings
 * kept, so pages that turn out not to be listings don't push N up ("2 of 26",
 * "3 of 27") — they are reported as skipped instead.
 */
export const fetchProgress = (
  candidates: number,
  limit: number | undefined,
  read: number,
  kept: number
): { total: number; done: number } => {
  if (!limit || limit < 1 || limit >= candidates) return { total: candidates, done: Math.min(read, candidates) };
  return { total: limit, done: Math.min(kept, limit) };
};
