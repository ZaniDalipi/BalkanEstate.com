import { useMemo } from 'react';
import { calculateMortgage, type MortgageResult, type SimpleLoanInput } from '../../domain/mortgage';
import { rateSegments, type RateSegment } from '../../domain/rateStructure';
import { summarizeExpenses, type ExpenseSummary } from '../../domain/expenses';
import { financingTotals, type FinancingTotals } from '../../domain/financingTotals';
import { expensesFromForm } from '../../domain/advancedForms';
import { parseLocaleNumber } from '../../domain/numberParsing';
import { LIMITS, type ValidationResult } from '../../domain/validation';
import type { AdvancedSettings, RateForm } from './useAdvancedSettings';

export interface FinancingModel {
  input: SimpleLoanInput;
  result: MortgageResult;
  segments: RateSegment[];
  expenses: ExpenseSummary;
  totals: FinancingTotals;
}

function segmentsFor(rate: RateForm, input: SimpleLoanInput): RateSegment[] {
  if (rate.kind === 'mixed') {
    const later = parseLocaleNumber(rate.laterRate, 'rate');
    if (later !== null && later >= 0 && later <= LIMITS.maxRatePct) {
      return rateSegments({ kind: 'mixed', initialRatePct: input.annualRatePct, fixedMonths: rate.fixedYears * 12, laterRatePct: later }, input.months);
    }
  }
  return rateSegments({ kind: 'fixed', annualRatePct: input.annualRatePct }, input.months);
}

/** Everything derived from the inputs; recomputed only when they change. */
export function useFinancingModel(validation: ValidationResult, advanced: AdvancedSettings): FinancingModel | null {
  return useMemo(() => {
    if (validation.ok === false) return null;
    const input = validation.value;
    const result = calculateMortgage(input);
    const segments = segmentsFor(advanced.rate, input);
    const { items } = expensesFromForm(advanced.expenses);
    const expenses = summarizeExpenses(items, {
      price: result.propertyPrice, loan: result.principal, vatIncludedInPrice: advanced.vatIncluded,
    });
    return { input, result, segments, expenses, totals: financingTotals(result, expenses, segments) };
  }, [validation, advanced.rate, advanced.expenses, advanced.vatIncluded]);
}
