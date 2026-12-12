/**
 * Why a listing page a fetch read was left out, so the owner can see what is
 * wrong with a feed instead of a counter that never moves:
 * - `loadFailed`: the page could not be loaded (timeout, 404, refused).
 * - `rateLimited`: the site kept answering 429 (too many requests), even
 *   after we waited as long as it asked.
 * - `blocked`: the site answered with a bot check instead of the page.
 * - `otherType`: the page has schema.org data, but not of a listing type.
 * - `noListingData`: the page has no listing data at all (no schema.org
 *   listing, no OpenGraph title with a price).
 */
export const SKIP_REASONS = ['loadFailed', 'rateLimited', 'blocked', 'otherType', 'noListingData'] as const;

export type SkipReason = (typeof SKIP_REASONS)[number];

/** Pages left out so far, by reason; reasons with none are left out. */
export type PageSkips = Partial<Record<SkipReason, number>>;

/** `skips` with one more page left out for `reason` (a new object). */
export const addSkip = (skips: PageSkips, reason: SkipReason): PageSkips => ({
  ...skips,
  [reason]: (skips[reason] ?? 0) + 1,
});

/** Marks the error a request fails with when the site keeps rate-limiting us (429). */
export const RATE_LIMITED_CODE = 'RATE_LIMITED';

/** A page that failed to load: rate-limited, or any other failure. */
export const loadFailureReason = (err: unknown): SkipReason =>
  (err as { code?: unknown } | undefined)?.code === RATE_LIMITED_CODE ? 'rateLimited' : 'loadFailed';

/**
 * A fetch stops when the site answers this many listing pages in a row with
 * a bot check: it is blocking us, and reading on would only send it more
 * requests it has said no to.
 */
export const MAX_BLOCKED_IN_A_ROW = 5;

/** Marks the error a fetch fails with when the site blocks every listing page with a bot check. */
export const SITE_BLOCKS_BOTS_CODE = 'siteBlocksBots';

export class SiteBlocksBotsError extends Error {
  readonly code = SITE_BLOCKS_BOTS_CODE;
  constructor(readonly url: string) {
    super(
      `${new URL(url).hostname} answers its listing pages with a bot check (a "verify you are human" page), ` +
        'so they cannot be read automatically. Ask the site for an XML or JSON export of the listings instead.'
    );
    this.name = 'SiteBlocksBotsError';
  }
}

/** Pages left out for any reason. */
export const skippedTotal = (skips: PageSkips | undefined): number =>
  SKIP_REASONS.reduce((sum, reason) => sum + (skips?.[reason] ?? 0), 0);
