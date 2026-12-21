/**
 * Works out what to tell a visitor about where an imported listing came from.
 *
 * `source` is the ListingSource slug. Feeds that users add get a generated
 * slug (`user-4407ec-1797249162386`), which means nothing to a visitor, so it
 * is never shown. The site is named after the original listing's web address
 * instead (`grunt-nekretnine.hr`), or after a hand-picked slug
 * (`grunt-nekretnine` → `Grunt Nekretnine`), and otherwise not at all.
 */
export interface ExternalListingSource {
  /** A name a visitor recognises, or null when there is none to show. */
  site: string | null;
  /** The original listing's address (http/https only), or null. */
  url: string | null;
}

const GENERATED_SLUG = /^user-[0-9a-f]{6}-\d+$/i;

function safeUrl(sourceUrl?: string): URL | null {
  if (!sourceUrl) return null;
  try {
    const url = new URL(sourceUrl);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

function slugLabel(source?: string): string | null {
  const slug = source?.trim();
  if (!slug || GENERATED_SLUG.test(slug)) return null;
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ') || null;
}

export function externalListingSource(source?: string, sourceUrl?: string): ExternalListingSource {
  const url = safeUrl(sourceUrl);
  const host = url?.hostname.replace(/^www\./i, '') || null;
  return { site: host ?? slugLabel(source), url: url ? url.href : null };
}
