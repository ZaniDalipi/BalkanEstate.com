/**
 * market-pages: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export type { MarketDeal, MarketHub, MarketCountrySummary, MarketPlaceSummary, PriceFigures, PriceTable } from './domain/marketTypes';
export { MARKET_SEGMENT, marketCountrySlug, marketPath } from './domain/marketRoutes';
export { useMarketHub, usePriceTable } from './presentation/hooks/useMarketData';
export { formatEuro } from './domain/marketPageText';
