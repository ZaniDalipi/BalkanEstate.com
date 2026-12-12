import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { FieldError } from '../../domain/validation';

const DEFAULTS: Record<FieldError, string> = {
  required: 'Please fill in this field.',
  notANumber: 'Enter a number, for example 3,2 or 132.000.',
  negative: 'The value cannot be negative.',
  priceZero: 'Enter a property price above 0 €.',
  priceTooHigh: 'Enter a price up to 1.000.000.000 €.',
  downAbovePrice: 'Your own money cannot be more than the property price.',
  percentAbove100: 'Enter a percentage between 0 and 100.',
  yearsRange: 'Enter a whole number of years between 1 and 40.',
  yearsWhole: 'Enter whole years, for example 25.',
  rateRange: 'Enter a rate between 0% and 30%.',
};

/** Turns a domain error code into a translated sentence. */
export function useErrorText(): (code: FieldError) => string {
  const { t } = useTranslation('calculators');
  return useCallback((code) => t(`financing.errors.${code}`, { defaultValue: DEFAULTS[code] }), [t]);
}
