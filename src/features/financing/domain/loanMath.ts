// The loan formulas are shared (src/shared/finance): the rent-vs-buy calculator uses them too.
export { annuityPayment, finite, monthlyRateOf, principalFromPayment, remainingBalance } from '@/src/shared/finance/loanMath';
