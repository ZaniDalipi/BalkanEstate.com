/**
 * saved-searches: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as PropertyAlert } from './infrastructure/models/PropertyAlert';
export { default as SavedSearch } from './infrastructure/models/SavedSearch';
