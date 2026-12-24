import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { UserRole } from '@/src/shared/types/models';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** "Create your agency": signs in, points to the agency one has, or opens the form. */
export function useCreateAgency(showMine: () => void) {
  const { t } = useTranslation('agents');
  const { state } = useAppContext();
  const currentUser = state.currentUser;
  const hasAgency = currentUser?.role === 'agent' && currentUser?.agencyId;
  // An agent by any of the signs the server accepts.
  const isUserAgent =
    currentUser?.availableRoles?.includes(UserRole.AGENT) ||
    currentUser?.role === UserRole.AGENT ||
    !!currentUser?.agentId ||
    !!currentUser?.licenseNumber;

  return () => {
    // Check if user is authenticated
    if (!state.isAuthenticated || !currentUser) {
      dialogActions.showAlert({
          type: 'warning',
          title: t('agencies.loginRequired'),
          message: t('agencies.loginToCreateAgency'),
        });
      dialogActions.openAuth('login');
      return;
    }

    // Check if user already has an agency
    if (hasAgency) {
      dialogActions.showAlert({
          type: 'info',
          title: t('agencies.alreadyHaveAgency'),
          message: t('agencies.viewYourAgency'),
        });
      showMine();
      return;
    }

    // Check if user is an agent
    if (!isUserAgent) {
      dialogActions.showAlert({
          type: 'warning',
          title: t('agencies.agentRequired'),
          message: t('agencies.becomeAgentFirst'),
        });
      // Navigate to profile page where they can become an agent
      navigate(paths.account('profile'));
      return;
    }

    // User is an agent without an agency - open the enterprise modal
    dialogActions.setEnterprise(true);
  };
}
