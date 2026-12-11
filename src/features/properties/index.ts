/**
 * properties: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getMyListings, getProperties, getPropertiesBySellerId, getProperty, getSearchListings } from './data/propertyApi';
export type { SearchListingsQuery } from './data/propertyApi';
export { propertyKeys } from './data/propertyKeys';
export { transformBackendProperty } from './domain/propertyFromRecord';
export type { PropertyRecord } from './domain/propertyRecord';
export type { MyListingsCounts } from './domain/myListings';
export { default as ExternalSourceBadge } from './presentation/components/ExternalSourceBadge';
export { useClosedProperties } from './presentation/hooks/useClosedProperties';
export { useMyListings } from './presentation/hooks/useMyListings';
export { useMyListingsInfinite } from './presentation/hooks/useMyListingsInfinite';
export { useProperty } from './presentation/hooks/useProperty';
export { useRealtimeProperties } from './presentation/hooks/useRealtimeProperties';
