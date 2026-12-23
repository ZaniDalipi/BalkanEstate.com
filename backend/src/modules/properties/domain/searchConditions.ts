/**
 * Search query → conditions on a listing. Pure: a value that does not parse is
 * ignored, so a hand-edited link never turns into an error.
 */

import type { MapArea } from './mapGrid';

type Condition = Record<string, unknown>;

const asNumber = (raw: unknown): number | null => {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

/** `field: [least, most]` query parameters. */
const RANGES: ReadonlyArray<[field: string, least: string | null, most: string | null]> = [
  ['price', 'minPrice', 'maxPrice'],
  ['beds', 'beds', null],
  ['baths', 'baths', null],
  ['livingRooms', 'livingRooms', null],
  ['kitchens', 'minKitchens', null],
  ['sqft', 'minSqft', 'maxSqft'],
  ['yearBuilt', 'minYearBuilt', 'maxYearBuilt'],
  ['parking', 'minParking', null],
  ['floorNumber', 'minFloorNumber', 'maxFloorNumber'],
];

/** Upper limits that a listing without the value still passes, unless known distances are asked for. */
const DISTANCES: ReadonlyArray<[field: string, param: string]> = [
  ['distanceToCenter', 'maxDistanceToCenter'],
  ['distanceToSea', 'maxDistanceToSea'],
  ['distanceToSchool', 'maxDistanceToSchool'],
  ['distanceToHospital', 'maxDistanceToHospital'],
];

const CHOICES = ['furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation'];

/** The map area asked for, or null unless all four edges are usable. */
export function mapArea(query: Record<string, unknown>): MapArea | null {
  const [south, west, north, east] = ['south', 'west', 'north', 'east'].map((edge) => asNumber(query[edge]));
  if (south === null || west === null || north === null || east === null) return null;
  if (south > north || west > east) return null;
  return { south, west, north, east };
}

export function searchConditions(query: Record<string, unknown>): Condition[] {
  const conditions: Condition[] = [];

  const area = mapArea(query);
  if (area) conditions.push({ lat: { $gte: area.south, $lte: area.north }, lng: { $gte: area.west, $lte: area.east } });

  for (const [field, leastParam, mostParam] of RANGES) {
    // Zero means "no limit", as it does on the search page.
    const least = leastParam ? asNumber(query[leastParam]) : null;
    const most = mostParam ? asNumber(query[mostParam]) : null;
    const range = { ...(least ? { $gte: least } : {}), ...(most ? { $lte: most } : {}) };
    if (Object.keys(range).length > 0) conditions.push({ [field]: range });
  }

  const mostBeds = asNumber(query.maxBeds);
  if (mostBeds !== null) conditions.push({ beds: { $not: { $gt: mostBeds } } });
  for (const [field, param] of DISTANCES) {
    const most = asNumber(query[param]);
    if (most === null) continue;
    conditions.push({ [field]: query.requireKnownDistances === 'true' ? { $lte: most } : { $not: { $gt: most } } });
  }

  for (const field of CHOICES) {
    const value = query[field];
    if (typeof value === 'string' && value && value !== 'any') conditions.push({ [field]: value });
  }

  if (query.sellerType === 'agent') conditions.push({ createdAsRole: 'agent' });
  if (query.sellerType === 'private') conditions.push({ createdAsRole: { $ne: 'agent' } });
  if (query.constructionStatus === 'under-construction') conditions.push({ constructionStatus: 'under-construction' });
  if (query.constructionStatus === 'ready') conditions.push({ constructionStatus: { $ne: 'under-construction' } });
  if (query.has360Tour === 'true') conditions.push({ hasVirtualTour360: true });

  return conditions;
}

/** What the public may see. Drafts and listings awaiting review are their owner's business. */
export const PUBLIC_STATUSES: readonly string[] = ['active', 'sold', 'rented'];

/** The statuses a visitor asks for beyond what is on the market; null when they do not. */
export function chosenStatuses(saleStatus: unknown): string[] | null {
  if (saleStatus === 'closed') return ['sold', 'rented'];
  if (saleStatus === 'all') return ['active', 'sold', 'rented'];
  return null;
}

/** Sort orders by the names clients use; anything else is newest first. */
export function searchSort(sortBy: unknown): Record<string, 1 | -1> {
  switch (sortBy) {
    case 'price-low':
    case 'price_asc':
      return { price: 1 };
    case 'price-high':
    case 'price_desc':
      return { price: -1 };
    case 'sqft-low':
    case 'sqft_asc':
    case 'area_asc':
      return { sqft: 1 };
    case 'sqft-high':
    case 'sqft_desc':
    case 'area_desc':
      return { sqft: -1 };
    case 'beds_desc':
      return { beds: -1 };
    case 'baths_desc':
      return { baths: -1 };
    case 'oldest':
      return { lastRenewed: 1 };
    default:
      return { lastRenewed: -1 };
  }
}
