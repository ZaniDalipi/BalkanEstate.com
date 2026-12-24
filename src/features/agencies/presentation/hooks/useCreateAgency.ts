import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { UserRole } from '@/src/shared/types/models';

/** "Create your agency": signs in, points to the agency one has, or opens the form. */
export function useCreateAgency(showMine: () => void) {
  const { t } = useTranslation('agents');
  const { dispatch, state } = useAppContext();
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
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'warning',
          title: t('agencies.loginRequired'),
          message: t('agencies.loginToCreateAgency'),
        },
      });
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
      return;
    }

    // Check if user already has an agency
    if (hasAgency) {
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'info',
          title: t('agencies.alreadyHaveAgency'),
          message: t('agencies.viewYourAgency'),
        },
      });
      showMine();
      return;
    }

    // Check if user is an agent
    if (!isUserAgent) {
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'warning',
          title: t('agencies.agentRequired'),
          message: t('agencies.becomeAgentFirst'),
        },
      });
      // Navigate to profile page where they can become an agent
      navigate(paths.account('profile'));
      return;
    }

    // User is an agent without an agency - open the enterprise modal
    dispatch({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true });
  };
}
