/** market: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { removeDuplicateCities } from './application/cityDuplicateCleanup';
export { ensureAllFeaturedCitiesExist, updateAllCityMarketData } from './application/cityMarketDataService';
export { runMonthlyCityMarketDigest } from './application/cityMarketDigestJob';
export { startCityMarketDataUpdateJob } from './application/updateCityMarketData';
export { default as cityMarketDataRoutes } from './presentation/cityMarketDataRoutes';
export { default as cityShowcaseRoutes } from './presentation/cityShowcaseRoutes';
export { default as marketPageRoutes, marketPriceRouter } from './presentation/marketPageRoutes';
export { default as villaDestinationRoutes } from './presentation/villaDestinationRoutes';
