import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlert } from '@/context/AlertContext';
import type { LimitName } from '../../domain/usage';
import { useAskForMore } from './useMyUsage';

/** Asks for more with one press, for a button in a message; says whether it was sent. */
export function useAskNow() {
  const { t } = useTranslation(['usage']);
  const { showSuccess, showError } = useAlert();
  const { mutateAsync } = useAskForMore();
  return useCallback(async (name: LimitName): Promise<void> => {
    try {
      await mutateAsync({ name });
      showSuccess(t('usage:ask.sentTitle', 'Request sent'), t('usage:ask.sentText', 'Our team will look at it and write to you.'));
    } catch {
      showError(t('usage:ask.failedTitle', 'The request was not sent'), t('usage:ask.failedText', 'Check your connection and try again.'));
    }
  }, [mutateAsync, showError, showSuccess, t]);
}
