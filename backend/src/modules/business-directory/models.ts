/**
 * business-directory: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as BusinessListing } from './infrastructure/models/BusinessListing';
