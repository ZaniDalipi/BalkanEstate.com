import { useTranslation } from 'react-i18next';
import { readApiError } from '@/src/features/developments/utils/apiError';
import { usePlanDate } from '@/src/features/my-plan/presentation/hooks/usePlanDate';
import { useLimitName } from './useLimitName';

/** The words of the request pages in admin. */
export function useRequestTexts() {
  const { t } = useTranslation(['admin', 'common']);
  const refusal = (error: unknown): string | undefined => {
    const { code } = readApiError(error);
    // They closed the password question themselves: nothing went wrong
    if (code === 'CONFIRMATION_CANCELLED') return undefined;
    return code === 'ALREADY_ANSWERED'
      ? t('admin:limitRequests.answered', 'Somebody already answered this request. Close this window and look at the list again.')
      : t('admin:limitRequests.failed', 'This did not work. Check your connection and try again.');
  };
  return { t, refusal, day: usePlanDate(), nameOf: useLimitName() };
}
