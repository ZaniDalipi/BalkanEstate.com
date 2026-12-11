/**
 * rental: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as MoveInCostBreakdown } from './presentation/components/MoveInCostBreakdown';
export { default as RentAffordabilityCalculator } from './presentation/components/RentAffordabilityCalculator';
export { default as RentalDashboardStats } from './presentation/components/RentalDashboardStats';
export { default as RentalHistorySection } from './presentation/components/RentalHistorySection';
export { default as RentalRulesByCountry } from './presentation/components/RentalRulesByCountry';
export { default as RentalTermsSection } from './presentation/components/RentalTermsSection';
export { default as ScheduleViewingModal } from './presentation/components/ScheduleViewingModal';
export { serializeBounds } from './presentation/hooks/useRentalSearch';
