import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';

/** "28 December 2026", in the language of the page. */
export function usePlanDate(): (value: string | null) => string {
  const { i18n } = useTranslation();
  const language = i18n?.language;
  return useCallback((value) => {
    const date = new Date(value ?? '');
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(toIntlLocale(language), { day: 'numeric', month: 'long', year: 'numeric' });
  }, [language]);
}
