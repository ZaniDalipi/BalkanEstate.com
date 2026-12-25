import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ATTRIBUTE_DISPLAY, PARKING_TYPE_FALLBACKS, isParkingTypeValue } from '@/src/shared/property/attributeDisplay';

/** Prints an attribute's value: a translated term, a measurement, or a count. */
export function useAttributeText() {
  const { t } = useTranslation(['property', 'agents']);
  return useCallback((attribute: string, value: number | string) => {
    const display = ATTRIBUTE_DISPLAY[attribute as keyof typeof ATTRIBUTE_DISPLAY];
    if (display?.valueKey && isParkingTypeValue(value)) {
      return t(`${display.valueKey}.${value}`, PARKING_TYPE_FALLBACKS[value]);
    }
    return display?.unit ? `${value} ${display.unit}` : String(value);
  }, [t]);
}
