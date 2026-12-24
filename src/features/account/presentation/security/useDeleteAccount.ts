import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { deleteAccount } from '../../data/accountApi';
import { serverMessage } from '../errorReason';

/** Deleting the account: the password (when it has one), a confirmation, then signed out and back to search. */
export function useDeleteAccount() {
  const { t } = useTranslation(['account']);
  const { state, dispatch } = useAppContext();
  const { confirm } = useConfirmation();
  const [password, setPasswordValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const hasPassword = state.currentUser?.hasPassword === true;
  const failed = () => t('security.deleteAccountFailed', 'Failed to delete account');

  const remove = async () => {
    setError('');
    if (hasPassword && !password.trim()) {
      setError(t('security.passwordRequiredToDelete', 'Please enter your password to confirm deletion'));
      return;
    }
    const confirmed = await confirm({
      title: t('security.deleteAccountTitle', 'Delete Account'),
      message: t('security.deleteAccountConfirm', 'This action is PERMANENT and cannot be undone. All your data, listings, and subscriptions will be deleted. Are you sure?'),
      confirmLabel: t('security.deleteAccountButton', 'Yes, Delete My Account'),
      cancelLabel: t('security.cancelButton', 'Cancel'),
      type: 'danger',
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      await deleteAccount(hasPassword ? password : null);
      localStorage.removeItem('balkan_estate_token');
      localStorage.removeItem('balkan_estate_refresh_token');
      dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
      navigate(paths.search());
    } catch (err) {
      setError(serverMessage(err) ?? failed());
    } finally {
      setBusy(false);
    }
  };

  return {
    hasPassword, password, busy, error,
    setPassword: (value: string) => { setPasswordValue(value); setError(''); },
    remove: () => void remove(),
  };
}
