/**
 * cities: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getCityMarketData, getFeaturedCities } from './data/cityApi';
export { featuredCityPoolQuery } from './data/featuredCityPool';
// The Wikipedia lead image of a city, used where a city has no photo of its own.
export { findWikipediaCityImage } from './data/wikipediaImage';
export { useCityMarketData } from './presentation/hooks/useCityQueries';
// Neighbourhood names and centres, used by the valuation wizard.
export { useSuburbData } from './presentation/hooks/useSuburbQueries';
