/**
 * inquiries: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as AgentInquiryModal } from './presentation/components/AgentInquiryModal';
export { default as PropertyInquiryModal } from './presentation/components/PropertyInquiryModal';
export { sendPropertyInquiry } from './data/inquiryApi';
export type { PropertyInquiry, InquiryReceipt } from './domain/inquiry';
