/**
 * subscription: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { useSubscriptionExpiry } from './presentation/expiry/useSubscriptionExpiry';
export { default as PlanTimeLeft } from './presentation/management/views/PlanTimeLeft';
export type { ExpiryCheckResult } from './domain/subscriptionTypes';
