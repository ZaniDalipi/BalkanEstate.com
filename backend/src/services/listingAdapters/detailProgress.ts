/**
 * "Reading listing details: X of N" for a fetch that reads one page per
 * candidate listing. N never changes once the reading starts, so the user
 * sees a fixed goal fill up instead of a target that keeps moving:
 *
 *   - With a limit below the number of candidates ("Fetch 25" from a sitemap
 *     of 5000 URLs), N is the limit and X the listings got so far. A page that
 *     turns out not to be a listing is read without moving X.
 *   - Otherwise every candidate page is read: N is the number of candidates
 *     and X the pages read so far.
 */
export interface DetailProgress {
  total: number;
  done: number;
}

export const detailProgress = (
  candidates: number,
  limit: number | undefined,
  read: number,
  kept: number
): DetailProgress => {
  if (limit && limit > 0 && limit < candidates) return { total: limit, done: Math.min(kept, limit) };
  return { total: candidates, done: Math.min(read, candidates) };
};
