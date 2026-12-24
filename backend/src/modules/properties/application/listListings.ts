import { pagingOf } from '../../../shared/utils/paging';
import { getHighlightingStats, sortPropertiesWithHighlighting } from '../../../utils/highlightingUtils';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { chosenStatuses, searchSort } from '../domain/searchConditions';
import { countAll, countListings, findListings } from '../infrastructure/listingRepository';
import { toListingCards } from './listingCards';
import { buildSearchFilter } from './searchFilter';

type Query = Record<string, unknown>;

const DEFAULT_LIMIT = 20;
/** The most one answer holds: what an agent's profile asks for. */
const MAX_LIMIT = 1000;
/** Read past the page, so promoted listings just after it can move up. */
const PROMOTED_LOOKAHEAD = 20;

function sortOf(query: Query, soonestFirst: boolean): Record<string, 1 | -1> {
  if (soonestFirst) return { nextEventAt: 1, _id: 1 };
  // Sold before active. Asked for by status, sold and let homes take their place in the
  // chosen order instead: put first, they would fill the answer and hide what is available.
  return { ...(chosenStatuses(query.saleStatus) ? {} : { status: -1 }), ...searchSort(query.sortBy) };
}

/** Promoted listings first, in their hourly rotation. */
function promotedFirst<T extends object>(listings: T[]): T[] {
  const hour = new Date().getHours();
  const sorted = sortPropertiesWithHighlighting(listings, hour);
  const stats = getHighlightingStats(sorted);
  if (stats.activePromotions > 0) {
    propertyLogger.info(`Highlighting stats: ${stats.premium} premium, ${stats.highlight} highlight, ${stats.featured} featured (rotation hour: ${hour})`);
  }
  return sorted;
}

/** One page of the listing search, as public cards. */
export async function listListings(query: Query) {
  const { conditions, isUnfiltered, soonestFirst } = await buildSearchFilter(query);
  const { page, limit, skip } = pagingOf(query, DEFAULT_LIMIT, MAX_LIMIT);

  const count = () => {
    // Counting is as costly as searching: left out when the caller has no use for it.
    if (query.count === 'false') return undefined;
    return isUnfiltered && page === 1 ? countAll() : countListings(conditions);
  };
  const [found, total] = await Promise.all([
    findListings(conditions, Math.min(limit + PROMOTED_LOOKAHEAD, limit * 2), { sort: sortOf(query, soonestFirst), skip }),
    count(),
  ]);

  // "Soonest open house / auction" is a date order the visitor asked for: kept as it is.
  const properties = await toListingCards((soonestFirst ? found : promotedFirst(found)).slice(0, limit));
  return {
    properties,
    pagination: {
      page,
      limit,
      total,
      pages: total ? Math.ceil(total / limit) : undefined,
      hasMore: properties.length === limit,
    },
  };
}
