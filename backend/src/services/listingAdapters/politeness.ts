/**
 * How long to wait between requests to a site, from what the site asks for.
 * Pure, so the rules can be tested without the network.
 */

/** Longest Retry-After we wait out inside one fetch; past it the page fails instead. */
export const MAX_RETRY_AFTER_MS = 120_000;

/**
 * The Crawl-delay robots.txt asks of us, in ms. Our own group's (named, or
 * `*`) when it has one; otherwise the strictest any group sets, since many
 * sites write the delay only for the crawlers they name ("ClaudeBot",
 * "GPTBot", …) and we are a crawler too. 0 when robots.txt sets none.
 */
export const crawlDelayMs = (robotsTxt: string, ownDelaySeconds: number | undefined): number => {
  if (ownDelaySeconds != null && Number.isFinite(ownDelaySeconds) && ownDelaySeconds > 0) {
    return Math.round(ownDelaySeconds * 1000);
  }
  let strictest = 0;
  for (const match of robotsTxt.matchAll(/^\s*crawl-delay\s*:\s*([\d.]+)/gim)) {
    const seconds = Number(match[1]);
    if (Number.isFinite(seconds) && seconds > strictest) strictest = seconds;
  }
  return Math.round(strictest * 1000);
};

/**
 * A 429's Retry-After header, in ms from `now`: seconds ("7") or an HTTP date.
 * `fallbackMs` when it is missing or unreadable.
 */
export const retryAfterMs = (header: unknown, now: number, fallbackMs: number): number => {
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value * 1000);
  if (typeof value !== 'string' || !value.trim()) return fallbackMs;
  const trimmed = value.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.max(0, Math.round(Number(trimmed) * 1000));
  const at = Date.parse(trimmed);
  return Number.isNaN(at) ? fallbackMs : Math.max(0, at - now);
};
