import { buildFeatureMatchClauses, parseFeatureMatchRequest } from '../../../services/featureMatch';
import { parseEventSearch } from '../../../services/listingEvents/eventSearchFilters';
import { propertyIdsWithOpenHouseBetween } from '../../../services/openHouse/openHouseService';
import { escapeRegex } from '../../../utils/escapeRegex';
import { resolveId } from '../../../utils/idObfuscation';
import { chosenStatuses, searchConditions } from '../domain/searchConditions';
import { agencySellerIds } from '../infrastructure/agencySellers';

type Condition = Record<string, unknown>;
type Query = Record<string, unknown>;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SearchFilter {
  /** Every condition, to be ANDed: spread into `{ $and: conditions }`. */
  conditions: Condition[];
  /** Nothing was asked for beyond "what is on the market". */
  isUnfiltered: boolean;
  /** Sort by the soonest open house or auction instead of `sortBy`. */
  soonestFirst: boolean;
}

/**
 * `saleStatus` is the visitor's choice: on the market, sold or let, or both.
 * Without it: on the market, plus what sold in the last day, and on the rental
 * search the homes that are let.
 */
function statusCondition({ status, saleStatus, listingType }: Query): Condition {
  if (status && status !== 'active') return { status };
  const chosen = chosenStatuses(saleStatus);
  if (chosen) return { status: { $in: chosen } };
  return {
    $or: [
      { status: 'active' },
      { status: 'sold', soldAt: { $gte: new Date(Date.now() - DAY_MS) } },
      ...(listingType === 'rent' && saleStatus !== 'available' ? [{ status: 'rented' }] : []),
    ],
  };
}

function typeConditions({ propertyType, excludePropertyType, listingType }: Query): Condition[] {
  const conditions: Condition[] = [];
  if (propertyType && propertyType !== 'any') conditions.push({ propertyType });
  // Luxury villas are admin-curated: hide only the ones left pending or
  // rejected. Villas from before the approval field existed stay visible.
  if (propertyType === 'luxury-villa') conditions.push({ villaApprovalStatus: { $nin: ['pending', 'rejected'] } });
  if (excludePropertyType) conditions.push({ propertyType: { $ne: excludePropertyType } });
  if (listingType && listingType !== 'any') conditions.push({ listingType });
  return conditions;
}

function priceChangeConditions({ hasDiscount, hasPriceIncrease }: Query): Condition[] {
  const had = { originalPrice: { $exists: true, $ne: null } };
  return [
    ...(hasDiscount === 'true' ? [had, { $expr: { $gt: ['$originalPrice', '$price'] } }] : []),
    ...(hasPriceIncrease === 'true' ? [had, { $expr: { $lt: ['$originalPrice', '$price'] } }] : []),
  ];
}

function pricePerSqmConditions({ minPricePerSqm, maxPricePerSqm }: Query): Condition[] {
  if (!minPricePerSqm && !maxPricePerSqm) return [];
  const perSqm = { $divide: ['$price', '$sqft'] };
  // `$and` in an expression stops at the first false, so nothing divides by zero.
  const checks: Condition[] = [{ $gt: ['$sqft', 0] }];
  if (minPricePerSqm) checks.push({ $gte: [perSqm, Number(minPricePerSqm)] });
  if (maxPricePerSqm) checks.push({ $lte: [perSqm, Number(maxPricePerSqm)] });
  return [{ $expr: { $and: checks } }];
}

async function sellerConditions({ sellerId, agencyId, createdAsRole }: Query): Promise<Condition[]> {
  const role = createdAsRole ? [{ createdAsRole }] : [];
  if (sellerId) return [...role, { sellerId: resolveId(String(sellerId)) ?? String(sellerId) }];
  if (typeof agencyId === 'string' && agencyId) {
    // An agency's own page counts only what was listed in the agent role.
    return [{ createdAsRole: 'agent' }, { sellerId: { $in: await agencySellerIds(agencyId) } }];
  }
  return role;
}

function textCondition(raw: unknown): Condition[] {
  if (!raw) return [];
  const text = String(raw);
  if (text.trim().length >= 2) return [{ $text: { $search: text } }];
  // One character is too short for the text index.
  const pattern = new RegExp(escapeRegex(text), 'i');
  return [{ $or: [{ address: pattern }, { city: pattern }] }];
}

/**
 * Search query → what to ask the listings collection. The one place that
 * decides which listings match, so a list and a count never disagree.
 * Compare text with the `en`, strength 2 collation: city and country ignore case.
 */
export async function buildSearchFilter(query: Query): Promise<SearchFilter> {
  const events = parseEventSearch(query, new Date());
  const window = events.openHouseWindow;
  const chosen: Condition[] = [
    ...typeConditions(query),
    ...(query.city ? [{ city: query.city }] : []),
    ...(query.country ? [{ country: query.country }] : []),
    ...(Number(query.maxDaysListed) > 0 ? [{ createdAt: { $gte: new Date(Date.now() - Number(query.maxDaysListed) * DAY_MS) } }] : []),
    ...priceChangeConditions(query),
    ...pricePerSqmConditions(query),
    ...(await sellerConditions(query)),
    ...textCondition(query.query),
    ...searchConditions(query),
    ...events.conditions,
    // Amenities and "yes" features, read from the whole listing.
    ...buildFeatureMatchClauses(parseFeatureMatchRequest(query)),
    ...(window ? [{ _id: { $in: await propertyIdsWithOpenHouseBetween(window.from, window.to) } }] : []),
  ];
  const hasStatus = Boolean((query.status && query.status !== 'active') || query.saleStatus);
  return {
    conditions: [statusCondition(query), ...chosen],
    isUnfiltered: chosen.length === 0 && !hasStatus,
    soonestFirst: events.soonestFirst,
  };
}
