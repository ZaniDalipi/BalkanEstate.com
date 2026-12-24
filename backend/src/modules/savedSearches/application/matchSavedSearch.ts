import { buildSearchFilter, countListings, findListings, idsAmong } from '../../properties';
import { cronLogger } from '../../../infrastructure/logging/logger';
import { listingQueryOf, type ListingQuery } from '../domain/listingQueryOf';
import { readArea } from '../domain/savedArea';
import { readFilters } from '../domain/savedFilters';
import { inBatches } from './inBatches';

/** The parts of a saved search that say what it looks for. */
export interface SavedCriteria {
  filters?: unknown;
  drawnBoundsJSON?: unknown;
}

/** An alert is about homes still on offer. */
const ON_OFFER = { status: 'active' };

/** What the search page would ask the database; null for a search whose area cannot be read, which finds nothing. */
export function queryOf(search: SavedCriteria, now = new Date()): ListingQuery | null {
  const saved = readArea(search.drawnBoundsJSON);
  return saved.ok ? listingQueryOf(readFilters(search.filters).filters, saved.area, now) : null;
}

/** Which of the listings `ids` a saved search finds, by the rules of the listing search. */
export async function matchesAmong(search: SavedCriteria, ids: readonly unknown[]): Promise<Set<string>> {
  const query = queryOf(search);
  if (!query || ids.length === 0) return new Set();
  const { query: text, ...rest } = query;
  const found = await idsAmong(ids, [ON_OFFER, ...(await buildSearchFilter(rest)).conditions]);
  // A text search reads every listing with the words, so it only runs for listings that pass all else.
  if (!text || found.length === 0) return new Set(found);
  return new Set(await idsAmong(found, (await buildSearchFilter({ query: text, status: 'active' })).conditions));
}

/** For many searches at once. One that fails finds nothing and does not hold up the others. */
export async function matchesFor<T extends SavedCriteria>(searches: readonly T[], ids: readonly unknown[]): Promise<Map<T, Set<string>>> {
  const found = await inBatches(searches, (search) =>
    matchesAmong(search, ids).catch((error) => {
      cronLogger.error('Saved search could not be matched:', error);
      return new Set<string>();
    }));
  return new Map(searches.map((search, index) => [search, found[index]]));
}

/** The newest listings on offer that any of the searches find, at most `limit` per search. */
export async function newestMatches(searches: readonly SavedCriteria[], limit: number): Promise<any[]> {
  const found = await inBatches(searches, async (search) => {
    const query = queryOf(search);
    if (!query) return [];
    const { conditions } = await buildSearchFilter(query);
    return findListings([ON_OFFER, ...conditions], limit, { sort: { createdAt: -1 } });
  });
  return found.flat();
}

export interface SearchCounts {
  /** Listings the search finds now. */
  total: number;
  /** Those listed since the search was last opened. */
  fresh: number;
}

export async function countMatches(search: SavedCriteria & { lastAccessed: Date }): Promise<SearchCounts> {
  const query = queryOf(search);
  if (!query) return { total: 0, fresh: 0 };
  const { conditions } = await buildSearchFilter(query);
  const [total, fresh] = await Promise.all([
    countListings(conditions),
    countListings([...conditions, { createdAt: { $gt: search.lastAccessed } }]),
  ]);
  return { total, fresh };
}
