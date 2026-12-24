/**
 * market: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as CityMarketData } from './infrastructure/models/CityMarketData';
export { default as CityPriceQuarter } from './infrastructure/models/CityPriceQuarter';
export { default as CityShowcase } from './infrastructure/models/CityShowcase';
export { default as VillaDestination } from './infrastructure/models/VillaDestination';
