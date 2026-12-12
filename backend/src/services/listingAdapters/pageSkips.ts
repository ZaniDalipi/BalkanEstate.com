/**
 * Why a listing page a fetch read was left out, so the owner can see what is
 * wrong with a feed instead of a counter that never moves:
 * - `loadFailed`: the page could not be loaded (timeout, 404, refused).
 * - `blocked`: the site answered with a bot check instead of the page.
 * - `otherType`: the page has schema.org data, but not of a listing type.
 * - `noListingData`: the page has no listing data at all (no schema.org
 *   listing, no OpenGraph title with a price).
 */
export const SKIP_REASONS = ['loadFailed', 'blocked', 'otherType', 'noListingData'] as const;

export type SkipReason = (typeof SKIP_REASONS)[number];

/** Pages left out so far, by reason; reasons with none are left out. */
export type PageSkips = Partial<Record<SkipReason, number>>;

/** `skips` with one more page left out for `reason` (a new object). */
export const addSkip = (skips: PageSkips, reason: SkipReason): PageSkips => ({
  ...skips,
  [reason]: (skips[reason] ?? 0) + 1,
});

/** Pages left out for any reason. */
export const skippedTotal = (skips: PageSkips | undefined): number =>
  SKIP_REASONS.reduce((sum, reason) => sum + (skips?.[reason] ?? 0), 0);
