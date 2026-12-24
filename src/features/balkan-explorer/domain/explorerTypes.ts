import type { Point } from './mapProjection';

/** What a visitor is shopping for. Rent searches live on /rentals, sale on /search. */
export type ExplorerDeal = 'sale' | 'rent';

/** Property types the compact search offers (a subset of the app's filter values). */
export type ExplorerPropertyType = 'any' | 'apartment' | 'house' | 'villa' | 'land' | 'commercial';

/** One supported country, derived from the app's own country configuration. */
export interface ExplorerCountry {
  /** Key in `BALKAN_COUNTRIES` — the value `?country=` carries. */
  key: string;
  /** ISO 3166-1 alpha-2, upper-case (Kosovo is XK). */
  code: string;
  /** English name from the app's config: the fallback when a translation is missing. */
  name: string;
  /** Slug the market landing pages and `/api/market-pages` use. */
  marketSlug: string;
  flag: string;
  /** Southwest and northeast corners, as in `BALKAN_COUNTRIES`. */
  bounds: [[number, number], [number, number]];
}

/** The search controls' state. The selected country on the map *is* `countryKey`. */
export interface ExplorerFilters {
  deal: ExplorerDeal;
  countryKey: string | null;
  city: string;
  propertyType: ExplorerPropertyType;
}

export interface CityCount {
  slug: string;
  name: string;
  count: number;
}

export interface CountryStats {
  total: number;
  sale: number;
  rent: number;
  /** Cities that have live listings, biggest first. */
  cities: CityCount[];
}

/**
 * Where the numbers stand. "No listings" is `ready` with zeros; it is never
 * confused with a wait (`loading`) or a failure (`error`).
 */
export type ExplorerStats =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; byCode: Readonly<Record<string, CountryStats>> };

export interface CountryGeometry {
  d: string;
  anchor: Point;
}

/** The parts of a market overview (sale or rent) the explorer reads; the market-pages hub fits it. */
export interface ExplorerHubInput {
  countries: { code: string; count: number; cities: { slug: string; name: string; count: number }[] }[];
}

/** One place and deal in the price table, as far as the explorer reads it. */
export interface ExplorerPriceFigures {
  priceMedian: number | null;
  pricePerSqmMedian: number | null;
  pricedCount: number;
}

/** The parts of the market price table the explorer reads; the market-pages table fits it. */
export interface ExplorerPriceInput {
  countries: { code: string; cities: { name: string; sale: ExplorerPriceFigures; rent: ExplorerPriceFigures }[] }[];
}
