import { useTranslation } from 'react-i18next';
import { refusalFrom, useRefusalText } from '@/src/features/my-plan';
import type { BulkActionResult } from '../api/agencyDashboardApi';

export interface BulkOutcome { failed: boolean; text: string }

/** Says how many listings were changed, and why the others were not. */
export function useBulkOutcome() {
  const { t } = useTranslation(['agencyDashboard']);
  const refusalText = useRefusalText();

  const outcomeOf = ({ affected, refused, refusal }: BulkActionResult): BulkOutcome => {
    const done = t('agencyDashboard:properties.bulkDone', { defaultValue: 'Changed: {{number}}.', number: affected });
    if (refused === 0) return { failed: false, text: done };
    const not = t('agencyDashboard:properties.bulkRefused', { defaultValue: 'Not changed: {{number}}.', number: refused });
    return { failed: true, text: [done, not, refusal && refusalText(refusal).short].filter(Boolean).join(' ') };
  };

  const outcomeOfFailure = (error: unknown): BulkOutcome => {
    const refusal = refusalFrom(error);
    return { failed: true, text: refusal ? refusalText(refusal).short : t('agencyDashboard:properties.bulkFailed', 'Nothing was changed. Check your connection and try again.') };
  };

  return { outcomeOf, outcomeOfFailure };
}
