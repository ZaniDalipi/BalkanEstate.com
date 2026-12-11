import { annuityPayment, finite } from './loanMath';

export interface SimpleLoanInput {
  /** Property price in EUR. */
  propertyPrice: number;
  /** Buyer's own contribution in EUR, 0 ≤ downPayment ≤ propertyPrice. */
  downPayment: number;
  /** Nominal annual interest rate in percent (not APR / APRC). */
  annualRatePct: number;
  /** Repayment period in months. */
  months: number;
}

export interface MortgageResult {
  propertyPrice: number;
  downPayment: number;
  /** Amount borrowed from the bank. */
  principal: number;
  months: number;
  monthlyPayment: number;
  /** Everything paid to the bank: monthlyPayment × months. */
  totalBankRepayment: number;
  totalInterest: number;
  /** Own money + everything paid to the bank. Not the same as the purchase price. */
  totalPurchaseCost: number;
  /** Share of the price paid by the buyer, 0–100. */
  downPaymentPct: number;
}

/** The standard result for a fixed-rate loan. Expects validated input. */
export function calculateMortgage(input: SimpleLoanInput): MortgageResult {
  const propertyPrice = Math.max(0, finite(input.propertyPrice));
  const downPayment = Math.min(propertyPrice, Math.max(0, finite(input.downPayment)));
  const principal = Math.max(0, propertyPrice - downPayment);
  const months = Math.max(0, Math.round(finite(input.months)));
  const monthlyPayment = annuityPayment(principal, input.annualRatePct, months);
  const totalBankRepayment = principal > 0 ? monthlyPayment * months : 0;
  const totalInterest = Math.max(0, totalBankRepayment - principal);
  return {
    propertyPrice,
    downPayment,
    principal,
    months,
    monthlyPayment,
    totalBankRepayment,
    totalInterest,
    totalPurchaseCost: downPayment + totalBankRepayment,
    downPaymentPct: propertyPrice > 0 ? (downPayment / propertyPrice) * 100 : 0,
  };
}
