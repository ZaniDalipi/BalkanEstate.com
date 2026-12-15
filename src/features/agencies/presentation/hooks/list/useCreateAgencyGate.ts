import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { isAgentUser } from '../../../domain/agencyManagement';

/**
 * "Create an agency": visitors sign in first, an agent who has one is shown it
 * (`onShowOwn`), non-agents become agents first; an agent without one gets the dialog.
 */
export const useCreateAgencyGate = (onShowOwn: () => void) => {
  const { t } = useTranslation(['agents']);
  const { dispatch, state } = useAppContext();
  const user = state.currentUser;
  const alert = (type: 'warning' | 'info', title: string, message: string) =>
    dispatch({ type: 'SHOW_ALERT', payload: { type, title: t(title), message: t(message) } });

  return () => {
    if (!state.isAuthenticated || !user) {
      alert('warning', 'agencies.loginRequired', 'agencies.loginToCreateAgency');
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
      return;
    }
    if (user.role === 'agent' && user.agencyId) {
      alert('info', 'agencies.alreadyHaveAgency', 'agencies.viewYourAgency');
      onShowOwn();
      return;
    }
    if (!isAgentUser(user)) {
      alert('warning', 'agencies.agentRequired', 'agencies.becomeAgentFirst');
      navigate(paths.account('profile'));
      return;
    }
    dispatch({ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true });
  };
};
