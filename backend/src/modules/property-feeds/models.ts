/**
 * property-feeds: collections other modules still read directly. A tracked exception
 * (see docs/architecture/DATABASE_ARCHITECTURE.md): prefer a function in index.ts.
 */
export { default as ImportedListingDraft } from './infrastructure/models/ImportedListingDraft';
