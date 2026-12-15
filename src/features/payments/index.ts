/**
 * payments: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components): the checkout
 * window is `PaymentWindow.lazy`.
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export type { PaymentWindowProps } from './presentation/checkout/paymentWindowProps';
export type { PlanInterval } from './domain/checkout';
