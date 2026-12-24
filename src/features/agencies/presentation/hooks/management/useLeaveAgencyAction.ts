import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import type { User } from '@/src/shared/types/models';
import { leaveAgency } from '../../../data/agencyApi';
import { userAfterLeavingAgency } from '../../../domain/leaveAgency';
import { errorText } from '../../httpError';
import type { ManagementStatus } from './managementStatus';

type Dispatch = ReturnType<typeof useAppContext>['dispatch'];
type UpdateUserPayload = Extract<Parameters<Dispatch>[0], { type: 'UPDATE_USER' }>['payload'];

/** Leaving the current agency after a confirmation; an agency-provided Pro plan ends with it. */
export const useLeaveAgencyAction = (currentUser: User, status: ManagementStatus, onLeft: () => void) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { dispatch } = useAppContext();
  const { confirm } = useConfirmation();
  const { success } = useNotification();

  return async () => {
    const confirmed = await confirm({
      title: t('agencies:management.leaveAgencyTitle', 'Leave Agency'),
      message: t('agencies:management.leaveAgencyMessage', 'Are you sure you want to leave {{name}}? Your agency-provided Pro plan will be canceled immediately and you will be downgraded to the Free tier.', { name: currentUser.agencyName }),
      confirmLabel: t('agencies:management.leaveAgency', 'Leave Agency'),
      cancelLabel: t('common:cancel', 'Cancel'),
      type: 'warning',
    });
    if (!confirmed) return;
    try {
      status.setLoading(true);
      const result = await leaveAgency();
      const payload = userAfterLeavingAgency(currentUser, result, t('agencies:badge.independentAgent', 'Independent Agent'));
      dispatch({ type: 'UPDATE_USER', payload: payload as UpdateUserPayload });
      // SubscriptionManagement and others drop the agency plan they hold.
      if (result.subscriptionRevoked) window.dispatchEvent(new Event('subscriptionRevoked'));
      await success(
        t('agencies:management.leaveAgencyTitle', 'Left Agency'),
        result.subscriptionRevoked
          ? t('agencies:management.leaveAgencyDoneWithDowngrade', 'You have successfully left the agency.\n\nYour agency-provided Pro plan has been canceled. You are now on the Free tier.')
          : t('agencies:management.leaveAgencyDone', 'You have successfully left the agency.\n\nYou are now an Independent Agent.'),
      );
      onLeft();
    } catch (err) {
      status.setError(errorText(err, 'Failed to leave agency. Please try again.'));
    } finally {
      status.setLoading(false);
    }
  };
};
