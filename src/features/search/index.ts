/**
 * search: public API. Code outside this feature imports only from here.
 * Re-exports only (ADR-0006): each name another feature uses, no `export *`,
 * no code with side effects. Add one export when another feature needs it.
 */
export { default as QuickFilterBar } from './presentation/components/quickFilters/QuickFilterBar';
export { SALE_QUICK_TYPES, RENTAL_QUICK_TYPES } from './domain/quickFilterTypes';
