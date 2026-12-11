import { calculateMortgage, type MortgageResult, type SimpleLoanInput } from './mortgage';

export const COMPARISON_YEARS = [10, 15, 20, 25, 30] as const;

export interface TermScenario {
  years: number;
  result: MortgageResult;
  isSelected: boolean;
  /** Differences against the currently selected period (this − selected). */
  diffMonthly: number;
  diffInterest: number;
  diffTotalCost: number;
}

/** Same price, own money and rate, different repayment periods. */
export function compareTerms(
  input: SimpleLoanInput,
  years: readonly number[] = COMPARISON_YEARS,
): TermScenario[] {
  const selected = calculateMortgage(input);
  return years.map((y) => {
    const result = calculateMortgage({ ...input, months: y * 12 });
    return {
      years: y,
      result,
      isSelected: y * 12 === input.months,
      diffMonthly: result.monthlyPayment - selected.monthlyPayment,
      diffInterest: result.totalInterest - selected.totalInterest,
      diffTotalCost: result.totalPurchaseCost - selected.totalPurchaseCost,
    };
  });
}
