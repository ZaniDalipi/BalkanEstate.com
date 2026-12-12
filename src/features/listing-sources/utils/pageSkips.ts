/**
 * Why listing pages a feed fetch read were left out (mirrors the server's
 * PageSkips): couldn't load, a bot check, schema.org data of another type,
 * or no listing data at all — or the site rate-limited us (429).
 */
export const SKIP_REASONS = ['noListingData', 'otherType', 'blocked', 'rateLimited', 'loadFailed'] as const;

export type SkipReason = (typeof SKIP_REASONS)[number];

export type PageSkips = Partial<Record<SkipReason, number>>;

export interface SkipSummary {
  total: number;
  /** Reasons with at least one page, most pages first. */
  reasons: Array<{ reason: SkipReason; count: number }>;
}

/** The pages left out, in all and per reason (most first), for the note under the progress. */
export const skipSummary = (skips: PageSkips | undefined): SkipSummary => {
  const reasons = SKIP_REASONS.map((reason) => ({ reason, count: Math.max(0, skips?.[reason] ?? 0) }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
  return { total: reasons.reduce((sum, r) => sum + r.count, 0), reasons };
};

/** Two skip counts say the same thing (so an unchanged poll doesn't re-render). */
export const sameSkips = (a: PageSkips | undefined, b: PageSkips | undefined): boolean =>
  SKIP_REASONS.every((reason) => (a?.[reason] ?? 0) === (b?.[reason] ?? 0));
