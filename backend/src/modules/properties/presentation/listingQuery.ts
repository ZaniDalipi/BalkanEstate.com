import type { Request } from 'express';
import { matchedData, query } from 'express-validator';
import { FEATURE_FLAGS } from '../../../services/featureMatch';
import { numberWithin, oneOf, text, texts } from '../domain/queryValues';

type Clean = (raw: unknown) => string | string[] | undefined;

const amount = numberWithin(-1e12, 1e12);
const lat = numberWithin(-90, 90);
const lng = numberWithin(-180, 180);
const yes = oneOf(['true']);
const all = (names: readonly string[], clean: Clean): [string, Clean][] => names.map((name) => [name, clean]);

/** Every parameter the listing search knows. Anything else never reaches it. */
const PARAMETERS = new Map<string, Clean>([
  ...all([
    'minPrice', 'maxPrice', 'minPricePerSqm', 'maxPricePerSqm', 'beds', 'maxBeds', 'baths', 'livingRooms', 'minKitchens',
    'minSqft', 'maxSqft', 'minYearBuilt', 'maxYearBuilt', 'minParking', 'minFloorNumber', 'maxFloorNumber',
    'maxDistanceToCenter', 'maxDistanceToSea', 'maxDistanceToSchool', 'maxDistanceToHospital', 'auctionWithinDays', 'zoom', 'page', 'limit',
  ], amount),
  ['maxDaysListed', numberWithin(0, 36_500)],
  ...all(['south', 'north'], lat),
  ...all(['west', 'east'], lng),
  ...all([
    'query', 'city', 'country', 'propertyType', 'excludePropertyType', 'listingType', 'furnishing', 'heatingType', 'condition', 'viewType',
    'energyRating', 'orientation', 'sellerId', 'agencyId', 'status', 'sortBy', 'openHouseFrom', 'openHouseTo',
  ], text),
  ...all(['hasDiscount', 'hasPriceIncrease', 'has360Tour', 'hasOpenHouse', 'hasAuction', 'requireKnownDistances'], yes),
  ['saleStatus', oneOf(['available', 'closed', 'all'])],
  ['sellerType', oneOf(['agent', 'private'])],
  ['createdAsRole', oneOf(['agent', 'private_seller'])],
  ['constructionStatus', oneOf(['under-construction', 'ready'])],
  ['count', oneOf(['false'])],
  ['features', texts],
  ['flags', (raw) => FEATURE_FLAGS.filter((flag) => String(raw).split(',').some((asked) => asked.trim() === flag)).join(',') || undefined],
]);

/**
 * Checks the search of GET /api/properties and /map-clusters.
 *
 * A filter that cannot be used is left out, so an old or hand-edited link still
 * opens. Only a `status` the public may not see is kept: it finds nothing.
 */
export const listingQuery = [...PARAMETERS].map(([name, clean]) => query(name).customSanitizer(clean));

/** What the request asks for, checked. Only for routes behind `listingQuery`. */
export const askedOf = (req: Request): Record<string, unknown> => matchedData(req, { locations: ['query'] });
