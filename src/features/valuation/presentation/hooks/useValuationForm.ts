import { useState } from 'react';
import { INITIAL_FORM_VALUES, type PickedPlace, type ValuationFormValues } from '../../domain/valuationForm';

export type SetFormValue = <K extends keyof ValuationFormValues>(field: K, value: ValuationFormValues[K]) => void;

/** The valuation form's values, one field at a time. */
export function useValuationForm() {
  const [values, setValues] = useState<ValuationFormValues>(INITIAL_FORM_VALUES);
  const set: SetFormValue = (field, value) => setValues(current => ({ ...current, [field]: value }));
  const setPlace = (place: PickedPlace) => setValues(current => ({ ...current, ...place }));
  return { values, set, setPlace };
}
