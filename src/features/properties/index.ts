/**
 * properties: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getMyListings, getProperty, propertyKeys } from './api';
export type { MyListingsCounts } from './api';
export { getProperties, getPropertiesBySellerId, transformBackendProperty } from './api/propertyApi';
export { default as ExternalSourceBadge } from './components/ExternalSourceBadge';
export { useClosedProperties, useMyListingsInfinite, useProperty, useRealtimeProperties } from './hooks';
export { useMyListings } from './hooks/useMyListings';
