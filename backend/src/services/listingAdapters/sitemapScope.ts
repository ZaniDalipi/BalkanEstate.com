/**
 * Sitemaps list a site's whole catalogue. When the feed is a search page
 * (e.g. `/pretraga/prodaja-stan-zagreb/`), keep the listings whose own
 * address says the same things: "prodaja", "stan", "zagreb".
 */

/** Fewer listings than this matching the search's words: the words don't describe the listings, keep them all. */
const MIN_SCOPED = 3;

const words = (path: string): string[] =>
  path
    .toLowerCase()
    .split(/[^a-z0-9À-ɏ]+/i)
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w));

const pathOf = (url: string): string => {
  try {
    return decodeURIComponent(new URL(url).pathname);
  } catch {
    return url;
  }
};

/** How many of the search's words a listing's address has (a word may continue: "stan" ↔ "stanovi"). */
const matches = (searchWords: readonly string[], url: string): number => {
  const own = words(pathOf(url));
  return searchWords.filter((w) => own.some((o) => o.startsWith(w))).length;
};

/**
 * The listings of `urls` that fit the search page `searchPath` best: those
 * that have the most of its words, as long as at least {@link MIN_SCOPED} do.
 * A word in every listing's address (or in none) changes nothing. When no
 * word narrows it down, every listing is kept.
 */
export const scopeToSearchPath = (urls: readonly string[], searchPath: string): string[] => {
  const searchWords = Array.from(new Set(words(searchPath)));
  if (!searchWords.length) return [...urls];
  const scored = urls.map((url) => ({ url, score: matches(searchWords, url) }));
  const best = Math.max(0, ...scored.map((s) => s.score));
  for (let need = best; need >= 1; need--) {
    const kept = scored.filter((s) => s.score >= need);
    if (kept.length >= MIN_SCOPED) return kept.map((s) => s.url);
  }
  return [...urls];
};
