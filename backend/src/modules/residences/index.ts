/** residences: what other modules may use. */
export { recomputeAgencyResidences } from './application/billing/residenceBillingService';
export { clearResidenceTermsCache } from './application/billing/residenceTerms';
export { NotFoundError } from './application/developmentListingService';
export {
  loadPhoto,
  residenceShareFacts,
  residenceShareImage,
  shareSummary,
} from './application/share/residenceShareImage';
export { CARD_H, CARD_W, clip, escapeXml, textWidth } from './application/share/shareCardLayout';
export { shareLang } from './application/share/shareCardText';
