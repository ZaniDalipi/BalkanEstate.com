/**
 * properties: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as ArchivedListing } from './infrastructure/models/ArchivedListing';
export { default as PriceHistory } from './infrastructure/models/PriceHistory';
export { type IProperty, type IPropertyImage, default as Property } from './infrastructure/models/Property';
export { default as SalesHistory } from './infrastructure/models/SalesHistory';
