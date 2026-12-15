// Public API of the financing feature. Re-exports only; pages load through *.page.ts.
export { default as ListingFinancing } from './presentation/components/ListingFinancing';
export type { ListingFinancingProps } from './presentation/components/ListingFinancing';
export { calculateMortgage } from './domain/mortgage';
export type { MortgageResult, SimpleLoanInput } from './domain/mortgage';
export { annuityPayment, remainingBalance, principalFromPayment } from './domain/loanMath';
export { formatEur } from './domain/eurFormat';
export {
  GLASS_SHELL, GLASS_CARD, GLASS_INSET, GLASS_FIELD, GLASS_FIELD_OK, GLASS_FIELD_ERROR, GLASS_BUTTON,
  SEGMENT_TRACK, SEGMENT_OPTION, SEGMENT_ON, SEGMENT_OFF, FIELD_LABEL, ICON_TILE,
} from './presentation/components/glassStyles';
