import { countryNameOf } from '../../properties';
import { FEATURE_FLAGS } from '../../../services/featureMatch';
import type { SavedArea } from './savedArea';
import type { SavedFilters } from './savedFilters';
import { restOfWeek, weekend } from './openHouseDays';
import { readTypedText } from './typedText';

/** Filters the listing search knows under the same name. */
const SAME_NAME = [
  'minPrice', 'maxPrice', 'beds', 'maxBeds', 'baths', 'livingRooms', 'minKitchens', 'minSqft', 'maxSqft', 'minPricePerSqm',
  'maxPricePerSqm', 'minYearBuilt', 'maxYearBuilt', 'minParking', 'minFloorNumber', 'maxFloorNumber', 'maxDistanceToCenter',
  'maxDistanceToSea', 'maxDistanceToSchool', 'maxDistanceToHospital', 'maxDaysListed', 'listingType', 'propertyType', 'sellerType',
  'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation', 'constructionStatus', 'saleStatus', 'sortBy',
] as const;
const YES_ONLY = ['has360Tour', 'hasDiscount', 'hasPriceIncrease', 'requireKnownDistances'] as const;

export type ListingQuery = Record<string, string | string[]>;

function eventParams(filters: SavedFilters, now: Date): ListingQuery {
  const days = filters.openHouseWeekend === true ? weekend(now) : filters.openHouseThisWeek === true ? restOfWeek(now) : null;
  const within = Number(filters.auctionWithinDays);
  return {
    ...(days ? { openHouseFrom: days.from.toISOString(), openHouseTo: days.to.toISOString() } : {}),
    ...(!days && filters.hasOpenHouse === true ? { hasOpenHouse: 'true' } : {}),
    ...(within > 0 ? { auctionWithinDays: String(within) } : filters.hasAuction === true ? { hasAuction: 'true' } : {}),
  };
}

/**
 * A saved search as the listing search's own query: what the page asks the
 * database for the same filters. From there on `buildSearchFilter` decides
 * what matches, for the page and for an alert alike. Pure.
 */
export function listingQueryOf(filters: SavedFilters, area: SavedArea | null, now: Date): ListingQuery {
  const query: ListingQuery = {};
  for (const name of SAME_NAME) {
    const value = filters[name];
    if (value !== null && value !== undefined && value !== '' && value !== 'any') query[name] = String(value);
  }
  for (const name of YES_ONLY) if (filters[name] === true) query[name] = 'true';

  const flags = FEATURE_FLAGS.filter((flag) => filters[flag] === true);
  if (flags.length > 0) query.flags = flags.join(',');
  if (Array.isArray(filters.amenities) && filters.amenities.length > 0) query.features = [...filters.amenities].sort();
  // Luxury villas have their own page and are only found when asked for.
  if (!query.propertyType) query.excludePropertyType = 'luxury-villa';

  const typed = readTypedText(typeof filters.query === 'string' ? filters.query : '');
  const country = countryNameOf(filters.country) ?? typed.country;
  if (typed.text) query.query = typed.text;
  if (country) query.country = country;

  const edges = area ? Object.entries(area).map(([edge, value]) => [edge, String(value)]) : [];
  return { ...query, ...eventParams(filters, now), ...Object.fromEntries(edges) };
}
