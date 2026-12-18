import { useCallback, useState } from 'react';
import { EMPTY_DRAFT, WIZARD_STEPS, validateStep, type StepError, type WizardDraft, type WizardStep } from '../../domain/wizard';
import { useValuationAnalytics } from './useValuationAnalytics';

/** Wizard state: the draft, the current step and the step's error. */
export function useWizard(initial: Partial<WizardDraft> = {}) {
  const [draft, setDraft] = useState<WizardDraft>({ ...EMPTY_DRAFT, ...initial });
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<StepError | null>(null);
  const track = useValuationAnalytics();
  const step: WizardStep = WIZARD_STEPS[index];

  const update = useCallback((patch: Partial<WizardDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  }, []);

  /** Validate the current step; on success move on and return true. */
  const next = useCallback((): boolean => {
    const problem = validateStep(step, draft, new Date().getFullYear());
    setError(problem);
    if (problem) return false;
    if (step === 'location') track('valuation_location_selected', { countryCode: draft.countryCode, precision: draft.lat === null ? 'city' : draft.precision });
    if (step === 'details') track('valuation_details_completed', { countryCode: draft.countryCode, propertyType: draft.propertyType ?? '' });
    setIndex((i) => Math.min(i + 1, WIZARD_STEPS.length - 1));
    return true;
  }, [step, draft, track]);

  const back = useCallback(() => { setError(null); setIndex((i) => Math.max(0, i - 1)); }, []);
  const goTo = useCallback((i: number) => { if (i < index) { setError(null); setIndex(i); } }, [index]);

  return { draft, update, step, index, isLast: index === WIZARD_STEPS.length - 1, next, back, goTo, error };
}
