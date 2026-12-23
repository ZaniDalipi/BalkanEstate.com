/**
 * promo: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { interleaveInFeedAds } from './presentation/components/InFeedSlot';
export { default as SideRailAds } from './presentation/components/SideRails';
export { default as AdSlot, default as Slot } from './presentation/components/slot/Slot';
export { installAdsenseDebug } from './presentation/dom/adsenseDebug';
export type { AdBannerAdmin, AdPage, AdPlacement } from './domain/promoTypes';
