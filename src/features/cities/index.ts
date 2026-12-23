/**
 * cities: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getCityMarketData, getFeaturedCities } from './data/cityApi';
export { useCityMarketData } from './presentation/hooks/useCityQueries';
// Neighbourhood names and centres, used by the valuation wizard.
export { useSuburbData } from './presentation/hooks/useSuburbQueries';
