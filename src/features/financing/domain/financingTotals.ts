import { buildSchedule } from './amortization';
import type { MortgageResult } from './mortgage';
import type { ExpenseSummary } from './expenses';
import type { RateSegment } from './rateStructure';

export interface FinancingTotals {
  /** Loan for the property plus expenses financed into it. */
  financedPrincipal: number;
  /** First regular instalment. */
  monthlyPayment: number;
  /** Instalment after the first rate change, when the rate structure has one. */
  laterMonthlyPayment: number | null;
  /** Instalment plus the recurring expenses entered. */
  monthlyHousingPayment: number;
  totalBankRepayment: number;
  totalInterest: number;
  /** Own money + expenses paid in cash at purchase. */
  upfrontCashRequired: number;
  /** Recurring expenses over the whole repayment period. */
  recurringOverLoan: number;
  /** Interest + every loan-related charge (upfront, financed, recurring). */
  totalBorrowingCost: number;
  /** Own money + bank repayment + upfront expenses + recurring expenses. */
  totalPurchaseCostWithExpenses: number;
}

/**
 * Adds the entered expenses and the rate structure to a result without double
 * counting: a financed expense is repaid through the instalments and so
 * appears only in the bank repayment, never again as cash.
 */
export function financingTotals(base: MortgageResult, expenses: ExpenseSummary, segments: RateSegment[]): FinancingTotals {
  const financedPrincipal = base.principal + expenses.financed;
  const schedule = buildSchedule({ principal: financedPrincipal, months: base.months, segments });
  const change = segments[1];
  const laterMonthlyPayment = change ? (schedule.rows[change.fromMonth - 1]?.payment ?? null) : null;
  const monthlyPayment = schedule.rows[0]?.payment ?? 0;
  const totalBankRepayment = schedule.totals.totalPaid;
  const totalInterest = schedule.totals.interest;
  const recurringOverLoan = expenses.monthlyEquivalent * base.months;
  const loanRelated = expenses.loanRelated;
  return {
    financedPrincipal,
    monthlyPayment,
    laterMonthlyPayment,
    monthlyHousingPayment: monthlyPayment + expenses.monthlyEquivalent,
    totalBankRepayment,
    totalInterest,
    upfrontCashRequired: base.downPayment + expenses.upfront,
    recurringOverLoan,
    totalBorrowingCost:
      totalInterest + loanRelated.upfront + loanRelated.financed + loanRelated.monthlyEquivalent * base.months,
    totalPurchaseCostWithExpenses: base.downPayment + totalBankRepayment + expenses.upfront + recurringOverLoan,
  };
}
