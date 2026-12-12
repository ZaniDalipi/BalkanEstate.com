import { useMemo } from 'react';
import { buildSchedule, type Schedule } from '../../domain/amortization';
import { extrasFromForm } from '../../domain/advancedForms';
import type { FinancingModel } from './useFinancingModel';
import type { AdvancedSettings } from './useAdvancedSettings';

/**
 * The full schedule with the rate structure, any valid extra payments and the
 * recurring loan-related fees. Built only by the panel that shows it.
 */
export function useSchedule(model: FinancingModel, advanced: AdvancedSettings): { schedule: Schedule; withExtras: boolean } {
  return useMemo(() => {
    const extras = extrasFromForm(advanced.extras, model.input.months);
    const withExtras = extras.ok && extras.any;
    const schedule = buildSchedule({
      principal: model.totals.financedPrincipal,
      months: model.input.months,
      segments: model.segments,
      extras: withExtras && extras.ok ? extras.value : undefined,
      monthlyFees: model.expenses.loanRelated.monthlyEquivalent,
    });
    return { schedule, withExtras };
  }, [model, advanced.extras]);
}
