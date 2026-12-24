import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { changePassword, setPasswordForSocialUser } from '@/src/features/auth';
import { newPasswordProblem } from '../../domain/passwordRules';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** How long the success message shows before a password change signs the user out. */
const SIGN_OUT_AFTER_MS = 2000;
const reason = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/**
 * Changing the password (signs out everywhere two seconds later), or setting
 * one for an account that signs in with Google or Apple (refreshes the session).
 */
export function usePasswordForm() {
  const { t } = useTranslation(['account']);
  const { state, dispatch, checkAuthStatus } = useAppContext();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signOutTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(signOutTimer.current), []);

  const user = state.currentUser;
  const setsPassword = !!user?.provider && user.provider !== 'local' && user.hasPassword !== true;

  /** Checks the new password; shows the first problem and answers false. */
  const checked = () => {
    setError(null);
    setSuccess(null);
    const problem = newPasswordProblem(next, repeat);
    if (problem) setError(problem.fallback ? t(problem.key, problem.fallback) : t(problem.key));
    return !problem;
  };

  const submitChange = async () => {
    if (!checked()) return;
    setBusy(true);
    try {
      await changePassword(current, next);
      setSuccess(t('security.passwordChangedSuccess'));
      setCurrent(''); setNext(''); setRepeat('');
      signOutTimer.current = setTimeout(() => {
        dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: false, user: null } });
        dialogActions.setAuthView('login');
        navigate(paths.search());
      }, SIGN_OUT_AFTER_MS);
    } catch (err) {
      setError(reason(err, 'Failed to change password'));
    } finally { setBusy(false); }
  };

  const submitSet = async () => {
    if (!checked()) return;
    setBusy(true);
    try {
      await setPasswordForSocialUser(next);
      setSuccess(t('security.passwordSetSuccess', 'Password set successfully! You can now also log in with your email and password.'));
      setNext(''); setRepeat('');
      await checkAuthStatus();
    } catch (err) {
      setError(reason(err, 'Failed to set password'));
    } finally { setBusy(false); }
  };

  return {
    setsPassword, current, next, repeat, setCurrent, setNext, setRepeat, error, success, busy,
    submit: (e: React.FormEvent) => { e.preventDefault(); void (setsPassword ? submitSet() : submitChange()); },
  };
}
