/**
 * promotions: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as PromotionModal } from './presentation/components/selector/PromotionModal';
export { default as PromotionSelector } from './presentation/components/selector/PromotionSelector';
export type { PromotionSelectorProps, PendingPromotion } from './presentation/hooks/selector/selectorProps';
export type { PromotionFilter, PromotionTierType, PromotionDuration } from './domain/promotionTypes';
