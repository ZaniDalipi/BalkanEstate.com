/**
 * The filters of a saved search, checked. Pure.
 *
 * `CRITERIA_VERSION` says which rules a search was saved under. Searches from
 * before it (no version) were stored as sent; reading them goes through the
 * same checks, so nothing in the database has to be rewritten.
 */
import { PROPERTY_TYPES } from '../../../shared/listing/propertyTypes';
import { decodeEntities } from './decodeEntities';

export const CRITERIA_VERSION = 2;

type Value = string | number | boolean | null | string[];
export type SavedFilters = Record<string, Value>;

/** The value as it may be stored; undefined when it cannot be used. */
type Read = (raw: unknown) => Value | undefined;

const MAX_TEXT = 200;
const MAX_AMENITIES = 30;
const MAX_NUMBER = 1e12;

const amount: Read = (raw) => (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= MAX_NUMBER ? raw : undefined);
const yesNo: Read = (raw) => (typeof raw === 'boolean' ? raw : undefined);
const text: Read = (raw) => (typeof raw === 'string' ? decodeEntities(raw).trim().slice(0, MAX_TEXT) : undefined);
/** One word of a fixed list, such as `heat-pump` or `A+`; compared as text, so an unknown one finds nothing. */
const choice: Read = (raw) => (typeof raw === 'string' && /^[\w+-]{0,30}$/.test(raw) ? raw : undefined);
const oneOf = (...values: readonly string[]): Read => (raw) => (typeof raw === 'string' && values.includes(raw) ? raw : undefined);
const amenities: Read = (raw) =>
  Array.isArray(raw) && raw.length <= MAX_AMENITIES && raw.every((one) => typeof one === 'string')
    ? raw.map((one: string) => decodeEntities(one).trim().slice(0, MAX_TEXT)).filter(Boolean)
    : undefined;

const all = (names: readonly string[], read: Read): [string, Read][] => names.map((name) => [name, read]);

const READERS = new Map<string, Read>([
  ...all(['query', 'country'], text),
  ['listingType', oneOf('any', 'sale', 'rent')],
  ['propertyType', oneOf('any', ...PROPERTY_TYPES)],
  ['sellerType', oneOf('any', 'agent', 'private')],
  ['constructionStatus', oneOf('any', 'ready', 'under-construction')],
  ['saleStatus', oneOf('available', 'closed', 'all')],
  ...all(['sortBy', 'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation'], choice),
  ...all([
    'minPrice', 'maxPrice', 'beds', 'maxBeds', 'baths', 'livingRooms', 'minKitchens', 'minSqft', 'maxSqft',
    'minPricePerSqm', 'maxPricePerSqm', 'minYearBuilt', 'maxYearBuilt', 'minParking', 'minFloorNumber', 'maxFloorNumber',
    'maxDistanceToCenter', 'maxDistanceToSea', 'maxDistanceToSchool', 'maxDistanceToHospital', 'maxDaysListed', 'auctionWithinDays',
  ], amount),
  ...all([
    'hasBalcony', 'hasTerrace', 'hasBasement', 'hasGarden', 'hasElevator', 'hasSecurity', 'hasAirConditioning', 'hasPool',
    'petsAllowed', 'has360Tour', 'hasDiscount', 'hasPriceIncrease', 'hasOpenHouse', 'openHouseWeekend', 'openHouseThisWeek',
    'hasAuction', 'requireKnownDistances',
  ], yesNo),
  ['amenities', amenities],
]);

export interface ReadFilters {
  filters: SavedFilters;
  /** Known filters whose value cannot be used. Unknown names are dropped without a word. */
  invalid: string[];
}

export function readFilters(raw: unknown): ReadFilters {
  const filters: SavedFilters = {};
  const invalid: string[] = [];
  const given = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  for (const [name, read] of READERS) {
    if (!Object.prototype.hasOwnProperty.call(given, name) || given[name] === undefined) continue;
    const value = given[name] === null ? null : read(given[name]);
    if (value === undefined) invalid.push(name);
    else filters[name] = value;
  }
  return { filters, invalid };
}
