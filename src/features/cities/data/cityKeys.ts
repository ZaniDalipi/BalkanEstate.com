/**
 * Query keys of the cities feature. The shapes are the ones the hooks used
 * before the feature was layered (cityInsightsKeys moved here from
 * src/shared/query/queryKeys).
 */

export const cityKeys = {
  all: ['cities'] as const,
  featured: (limit?: number) => [...cityKeys.all, 'featured', { limit }] as const,
  byCountry: (country: string) => [...cityKeys.all, 'country', country] as const,
  marketData: (city: string, country: string) =>
    [...cityKeys.all, 'marketData', city, country] as const,
  /** The 50-city pool the home page's popular cities and the seller's market tips read. */
  featuredPool: () => ['featuredCities'] as const,
};

export const suburbKeys = {
  all: ['suburbs'] as const,
  byCity: (city: string, country: string) =>
    [...suburbKeys.all, 'city', city, country] as const,
  images: (city: string, country: string) =>
    [...suburbKeys.all, 'images', city, country] as const,
  geodata: (city: string, country: string) =>
    [...suburbKeys.all, 'geodata', city, country] as const,
  facts: (city: string, country: string) =>
    [...suburbKeys.all, 'facts', city, country] as const,
};

/** The quarterly price history and the country's economic indicators. */
export const cityInsightsKeys = {
  all: ['cityInsights'] as const,
  history: (city: string, country: string) => [...cityInsightsKeys.all, 'history', city, country] as const,
  economic: (country: string) => [...cityInsightsKeys.all, 'economic', country] as const,
};

export const savedCityKeys = {
  all: ['savedCities'] as const,
  list: () => [...savedCityKeys.all, 'list'] as const,
};
