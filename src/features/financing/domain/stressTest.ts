import { annuityPayment, remainingBalance } from './loanMath';

export interface StressInput {
  principal: number;
  annualRatePct: number;
  months: number;
  /** Rate rise in percentage points. */
  deltaPct: number;
  /**
   * Payments made at the original rate before the rise. 0 = the higher rate
   * applies from the first payment; k = it applies after an initial fixed
   * period of k payments, to the outstanding balance and remaining months.
   */
  afterMonths: number;
}

export interface StressResult {
  originalPayment: number;
  simulatedPayment: number;
  monthlyIncrease: number;
  annualIncrease: number;
  /** Extra interest over the rest of the loan under the simulated rate. */
  additionalInterest: number;
  /** Balance the new rate is applied to. */
  balanceAtChange: number;
  remainingMonths: number;
}

export function stressTest(input: StressInput): StressResult {
  const k = Math.min(Math.max(0, Math.round(input.afterMonths)), input.months);
  const remainingMonths = input.months - k;
  const balanceAtChange = k === 0
    ? Math.max(0, input.principal)
    : remainingBalance(input.principal, input.annualRatePct, input.months, k);
  const originalPayment = annuityPayment(balanceAtChange, input.annualRatePct, remainingMonths);
  const simulatedPayment = annuityPayment(balanceAtChange, input.annualRatePct + input.deltaPct, remainingMonths);
  const monthlyIncrease = simulatedPayment - originalPayment;
  return {
    originalPayment,
    simulatedPayment,
    monthlyIncrease,
    annualIncrease: monthlyIncrease * 12,
    additionalInterest: monthlyIncrease * remainingMonths,
    balanceAtChange,
    remainingMonths,
  };
}
