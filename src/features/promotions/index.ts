/**
 * promotions: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as PromotedPropertyCard, TIER_CONFIG } from './components/PromotedPropertyCard';
export { default as PromotionHistoryModal } from './components/PromotionHistoryModal';
export { default as PromotionModal } from './components/PromotionModal';
export { default as PromotionSelector } from './components/PromotionSelector';
export { useAutoExtendCheckout, usePromotionsQuery, useRefreshPromotions, useToggleAutoExtend } from './hooks/usePromotionData';
export type { PromotionFilter } from './hooks/usePromotionData';
