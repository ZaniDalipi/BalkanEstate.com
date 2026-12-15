/**
 * property-details: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as FloorPlanViewerModal } from './presentation/components/FloorPlanViewerModal';
export { default as HighlightedPropertiesSection } from './presentation/components/HighlightedPropertiesSection';
export { default as ImageViewerModal } from './presentation/components/ImageViewerModal';
export { default as PropertyCard } from './presentation/components/PropertyCard';
export { default as PropertyCardSkeleton } from './presentation/components/PropertyCardSkeleton';
