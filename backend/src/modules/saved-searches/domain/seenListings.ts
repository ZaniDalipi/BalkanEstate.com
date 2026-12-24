import { resolveId } from '../../../shared/utils/idObfuscation';

/** More than anyone opens; the oldest go first. */
const MAX_SEEN = 5000;

/** The listings a search has already shown, with `shown` added. Ids as clients know them or as stored; both end up as stored. */
export function seenWith(seen: readonly string[], shown: unknown): string[] {
  const added = Array.isArray(shown) ? shown : [];
  const ids = [...seen, ...added].flatMap((id) => (typeof id === 'string' && resolveId(id)) || []);
  return [...new Set(ids)].slice(-MAX_SEEN);
}

/** Has this search shown the listing before? */
export const hasSeen = (seen: readonly string[], listingId: string): boolean => seen.some((id) => id === listingId || resolveId(id) === listingId);
