/**
 * auctions: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as AuctionFields } from './presentation/components/AuctionFields';
export { auctionToForm, draftAuction } from './domain/auctionDraft';
export type { AuctionError, AuctionFormValues } from './domain/auctionDraft';
export { default as ManageAuction } from './presentation/components/ManageAuction';
