// Public API of the market-pages feature. Re-exports only.
// The landing pages themselves load through the router; this is what other features may use.
export { useMarketHub, usePriceTable } from './hooks/useMarketData';
export { formatEuro } from './utils/marketPageText';
export type { MarketDeal, MarketHub, MarketCountrySummary, MarketPlaceSummary, PriceFigures, PriceTable } from './types';
