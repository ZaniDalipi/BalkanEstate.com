import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { validateFullPhone } from './phoneNumber';

/** Says what is wrong with a phone number, in the reader's language; null when it is right. The same check on every form. */
export function usePhoneProblem() {
  const { t } = useTranslation(['auth']);
  return useCallback((fullPhone: string | undefined, required = false): string | null =>
    validateFullPhone(fullPhone ?? '', required, (key, fallback, options) => t(key, fallback, options)), [t]);
}
