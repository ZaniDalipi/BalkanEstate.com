/**
 * properties: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getMapClusters, getMyListings, getProperties, getPropertiesBySellerId, getProperty } from './data/propertyApi';
export type { MapClustersAnswer } from './data/propertyApi';
export {
  addRentalHistoryEntry, createListing, deleteProperty, deleteRentalHistoryEntry, markPropertyAsAvailable,
  markPropertyAsRented, markPropertyAsSold, reassignPropertyRole, renewProperty, updateListing, uploadPropertyImages,
} from './data/listingWriteApi';
export type { RenewAnswer, RentalHistoryEntryInput, SubscriptionUsage, UploadedImage } from './data/listingWriteApi';
export { getSearchListings } from './data/searchListingsApi';
export type { SearchListingsQuery } from './data/searchListingsApi';
export { propertyKeys } from './data/propertyKeys';
export { transformBackendProperty } from './domain/propertyFromRecord';
export type { PropertyRecord } from './domain/propertyRecord';
export type { MyListingsCounts } from './domain/myListings';
export { default as OriginalListingLink } from './presentation/components/OriginalListingLink';
export { originalListingUrl } from './domain/originalListingUrl';
export { mostSimilar, otherActive } from './domain/similarListings';
export { useRelatedListings } from './presentation/hooks/useRelatedListings';
export type { RelatedScope } from './presentation/hooks/useRelatedListings';
export { useMyListings } from './presentation/hooks/useMyListings';
export { useMyListingsInfinite } from './presentation/hooks/useMyListingsInfinite';
export { useProperty } from './presentation/hooks/useProperty';
export { useRealtimeProperties } from './presentation/hooks/useRealtimeProperties';
export {
  listingActions, loadListings, useLoadedListings, useLoadingListings, loadedListingsNow, resetLoadedListings,
} from './presentation/state/loadedListingsStore';
