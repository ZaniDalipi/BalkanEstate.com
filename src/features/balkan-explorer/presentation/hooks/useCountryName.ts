import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ExplorerCountry } from '../../domain/explorerTypes';

/** A country's name in the visitor's language, from the app's own `common:countries.*`. */
export function useCountryName() {
  const { t } = useTranslation('common');
  return useCallback((country: ExplorerCountry) => t(`countries.${country.key}`, { defaultValue: country.name }), [t]);
}
