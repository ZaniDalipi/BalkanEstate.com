// Public API of the financing feature. Re-exports only; pages load through *.page.ts.
export { default as ListingFinancing } from './presentation/components/ListingFinancing';
export type { ListingFinancingProps } from './presentation/components/ListingFinancing';
export { calculateMortgage } from './domain/mortgage';
export type { MortgageResult, SimpleLoanInput } from './domain/mortgage';
export { annuityPayment, remainingBalance, principalFromPayment } from './domain/loanMath';
export { formatEur } from './domain/eurFormat';
