import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { resetPassword } from '../../../data/authApi';
import { checkPasswordRequirements, meetsAllRequirements } from '../../../domain/passwordRules';
import { dialogActions } from '@/src/app/store/dialogsStore';

const tokenFromUrl = () => new URLSearchParams(window.location.search).get('token') || '';

/**
 * The reset form behind the emailed link: the link's token, the new password
 * (checked against the rules), and sending it. Success signs the user in and
 * goes home after 2 s.
 */
export function useResetPassword() {
    const { t } = useTranslation(['auth']);
    const { dispatch } = useAppContext();
    const [token] = useState(tokenFromUrl);
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(() => (token ? null : t('resetPassword.errors.invalidToken')));
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const redirect = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(redirect.current), []);

    const requirements = checkPasswordRequirements(password);

    const changePassword = (value: string) => {
        setPassword(value);
        if (meetsAllRequirements(checkPasswordRequirements(value))) setError(null);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (password !== confirmPassword) return setError(t('resetPassword.errors.passwordsMismatch'));
        if (!meetsAllRequirements(requirements)) return setError(t('resetPassword.errors.requirementsFailed'));
        if (!token) return setError(t('resetPassword.errors.tokenInvalid'));

        setIsLoading(true);
        try {
            const user = await resetPassword(token, password);
            setSuccess(true);
            dispatch({ type: 'SET_AUTH_STATE', payload: { isAuthenticated: true, user } });
            redirect.current = setTimeout(() => {
                navigate(paths.search());
                navigate(paths.home());
            }, 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : t('resetPassword.errors.failedToReset'));
        } finally {
            setIsLoading(false);
        }
    };

    const backToLogin = () => {
        navigate(paths.search());
        dialogActions.setAuthView('login');
        navigate(paths.home());
    };

    return { token, password, confirmPassword, setConfirmPassword, changePassword, requirements, error, isLoading, success, submit, backToLogin };
}
