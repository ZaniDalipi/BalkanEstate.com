/**
 * rental: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as MoveInCostBreakdown } from './components/MoveInCostBreakdown';
export { default as RentAffordabilityCalculator } from './components/RentAffordabilityCalculator';
export { default as RentalDashboardStats } from './components/RentalDashboardStats';
export { default as RentalHistorySection } from './components/RentalHistorySection';
export { default as RentalRulesByCountry } from './components/RentalRulesByCountry';
export { default as RentalTermsSection } from './components/RentalTermsSection';
export { default as ScheduleViewingModal } from './components/ScheduleViewingModal';
export { serializeBounds } from './hooks/useRentalSearch';
