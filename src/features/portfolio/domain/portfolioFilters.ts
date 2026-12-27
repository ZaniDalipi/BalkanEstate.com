/** Narrowing a portfolio by what a listing is, and the order it is shown in. Pure. */

import type { Property } from '@/types';
import { normalizePlaceName } from '@/src/shared/geo/normalize';

export const LISTING_KINDS = ['apartment', 'house', 'villa', 'luxury-villa', 'commercial', 'land', 'parking', 'other'] as const;
export const ROOM_STEPS = [1, 2, 3, 4, 5] as const;
export const BUILDS = ['ready', 'under-construction'] as const;
export const PORTFOLIO_SORTS = ['newest', 'price-asc', 'price-desc', 'size-desc'] as const;
export type ListingKind = (typeof LISTING_KINDS)[number];
export type RoomStep = (typeof ROOM_STEPS)[number];
export type Build = (typeof BUILDS)[number];
export type PortfolioSort = (typeof PORTFOLIO_SORTS)[number];

/** Null: not asked for. */
export interface PortfolioFilters {
  kind: ListingKind | null;
  city: string | null;
  /** At least this many. */
  beds: RoomStep | null;
  baths: RoomStep | null;
  minPrice: number | null;
  maxPrice: number | null;
  minSize: number | null;
  maxSize: number | null;
  build: Build | null;
}

export const NO_FILTERS: PortfolioFilters = {
  kind: null, city: null, beds: null, baths: null, minPrice: null, maxPrice: null, minSize: null, maxSize: null, build: null,
};

const buildOf = (property: Property): Build => (property.constructionStatus === 'under-construction' ? 'under-construction' : 'ready');
const kindOf = (property: Property): ListingKind => LISTING_KINDS.find((kind) => kind === property.propertyType) ?? 'other';
const cityOf = (property: Property): string => normalizePlaceName(property.city ?? '');

/** A listing that does not give the number is left out once it is asked for. */
function within(value: number | undefined, min: number | null, max: number | null): boolean {
  if (min === null && max === null) return true;
  if (!value || value <= 0) return false;
  return value >= (min ?? 0) && value <= (max ?? Infinity);
}

export function filterListings(listings: readonly Property[], filters: PortfolioFilters): readonly Property[] {
  if (countFilters(filters) === 0) return listings;
  const city = filters.city && normalizePlaceName(filters.city);
  return listings.filter((property) =>
    (!filters.kind || kindOf(property) === filters.kind)
    && (!city || cityOf(property) === city)
    && within(property.beds, filters.beds, null)
    && within(property.baths, filters.baths, null)
    && within(property.price, filters.minPrice, filters.maxPrice)
    && within(property.sqft, filters.minSize, filters.maxSize)
    && (!filters.build || buildOf(property) === filters.build));
}

/** How many filters are set; a range is one, whichever ends it has. */
export const countFilters = ({ minPrice, maxPrice, minSize, maxSize, ...rest }: PortfolioFilters): number =>
  [rest.kind, rest.city, rest.beds, rest.baths, rest.build, minPrice ?? maxPrice, minSize ?? maxSize].filter((value) => value !== null && value !== '').length;

/** In the order they came for "newest". A listing without the number goes last, whichever way round. */
export function sortListings(listings: readonly Property[], sort: PortfolioSort): readonly Property[] {
  if (sort === 'newest') return listings;
  const value = (property: Property): number => (sort === 'size-desc' ? property.sqft : property.price) || 0;
  const direction = sort === 'price-asc' ? 1 : -1;
  return [...listings].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    if (!x || !y) return Number(!x) - Number(!y);
    return (x - y) * direction;
  });
}

export interface FilterOptions {
  kinds: ListingKind[];
  cities: string[];
  /** Whether asking makes sense here: land has no bedrooms, and most have nothing being built. */
  beds: boolean;
  baths: boolean;
  builds: boolean;
}

/** What there is to choose between in these listings. */
export function filterOptions(listings: readonly Property[]): FilterOptions {
  const kinds = new Set(listings.map(kindOf));
  const cities = new Map(listings.filter(cityOf).map((property) => [cityOf(property), property.city.trim()]));
  return {
    kinds: LISTING_KINDS.filter((kind) => kinds.has(kind)),
    cities: [...cities.values()].sort((a, b) => a.localeCompare(b)),
    beds: listings.some(({ beds }) => beds),
    baths: listings.some(({ baths }) => baths),
    builds: new Set(listings.map(buildOf)).size > 1,
  };
}
