import { useEffect, useMemo, useState } from 'react';
import {
  ADVANCED_DEFAULTS, compareRentAndBuy, parseRentVsBuyInputs, rentVsBuyVerdict, suggestedRentFor,
  type AdvancedField, type AdvancedValues, type CalculationResults,
} from '../../domain/rentVsBuy';

/** Debounce for recalculating while a slider is dragged or a field typed. */
const CALC_DELAY_MS = 300;

/**
 * The rent-vs-buy inputs and their results. Results are recalculated 300 ms
 * after the last change and kept on screen meanwhile (`isCalculating`).
 */
export function useRentVsBuy(propertyPrice: number) {
  const suggestedRent = useMemo(() => suggestedRentFor(propertyPrice), [propertyPrice]);
  const [estimatedRent, setEstimatedRent] = useState('');
  const [planningToStay, setPlanningToStay] = useState(8);
  const [advanced, setAdvanced] = useState<AdvancedValues>(ADVANCED_DEFAULTS);
  const [isCalculating, setIsCalculating] = useState(false);
  const [results, setResults] = useState<CalculationResults | null>(null);

  const setAdvancedField = (field: AdvancedField, value: string) =>
    setAdvanced(current => ({ ...current, [field]: value }));

  useEffect(() => {
    setIsCalculating(true);
    const timeoutId = setTimeout(() => {
      try {
        setResults(compareRentAndBuy(propertyPrice, parseRentVsBuyInputs(estimatedRent, suggestedRent, planningToStay, advanced)));
      } catch {
        setResults(null);
      } finally {
        setIsCalculating(false);
      }
    }, CALC_DELAY_MS);
    return () => clearTimeout(timeoutId);
  }, [propertyPrice, estimatedRent, suggestedRent, planningToStay, advanced]);

  const verdict = useMemo(() => (results ? rentVsBuyVerdict(results) : null), [results]);

  return {
    suggestedRent, estimatedRent, setEstimatedRent, planningToStay, setPlanningToStay,
    advanced, setAdvancedField, isCalculating, results, verdict,
  };
}
