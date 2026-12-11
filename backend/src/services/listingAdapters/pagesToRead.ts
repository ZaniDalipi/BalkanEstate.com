/**
 * How many listing pages a fetch will read, for "Reading listing details:
 * X of N". Without a limit, every candidate page. With one, only as many as
 * are still needed: the pages read so far plus one per listing still missing
 * (a page that turns out not to be a listing makes the fetch read one more),
 * never more than there are candidates.
 *
 * So "Fetch 25" from a sitemap of 5000 URLs reads "3 of 25", not "3 of 5000".
 */
export const pagesToRead = (candidates: number, limit: number | undefined, read: number, kept: number): number => {
  if (!limit || limit < 1) return candidates;
  return Math.min(candidates, read + Math.max(0, limit - kept));
};
