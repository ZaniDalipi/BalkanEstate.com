import { useMemo, useState } from 'react';
import type { ReferenceRate } from '../../domain/rateStructure';
import { defaultExpenseRows, EMPTY_EXTRAS, type ExpenseFormRow, type ExtrasForm } from '../../domain/advancedForms';

/** Rate structure as typed. The initial rate is always the main rate field. */
export type RateForm =
  | { kind: 'fixed' }
  | { kind: 'mixed'; fixedYears: number; laterRate: string }
  | { kind: 'variable'; reference: ReferenceRate; referenceRate: string; margin: string };

/** Advanced inputs shared by the panels that read them. Never persisted or shared. */
export function useAdvancedSettings() {
  const [rate, setRate] = useState<RateForm>({ kind: 'fixed' });
  const [expenses, setExpenses] = useState<ExpenseFormRow[]>(defaultExpenseRows);
  const [vatIncluded, setVatIncluded] = useState(true);
  const [extras, setExtras] = useState<ExtrasForm>(EMPTY_EXTRAS);
  return useMemo(() => ({
    rate, setRate, expenses, setExpenses, vatIncluded, setVatIncluded, extras, setExtras,
    reset: () => { setRate({ kind: 'fixed' }); setExpenses(defaultExpenseRows()); setVatIncluded(true); setExtras(EMPTY_EXTRAS); },
  }), [rate, expenses, vatIncluded, extras]);
}

export type AdvancedSettings = ReturnType<typeof useAdvancedSettings>;
