import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resendVerificationEmail, verifyEmail } from '../../../data/authApi';

const tokenFromUrl = () => new URLSearchParams(window.location.search).get('token');

/**
 * The emailed verification link: confirms its token once on arrival, then hands
 * over after 3 s (home when the answer signed the user in, sign-in otherwise).
 * When it fails, a new email can be asked for.
 */
export function useVerifyEmail(onVerificationComplete?: () => void) {
  const { t } = useTranslation(['auth']);
  const [token] = useState(tokenFromUrl);
  const [isVerifying, setIsVerifying] = useState(!!token);
  const [error, setError] = useState<string | null>(() =>
    token ? null : t('auth:verifyEmail.noToken', 'No verification token provided. Please check your email for the verification link.'));
  const [success, setSuccess] = useState(false);
  const [isAutoLoggedIn, setIsAutoLoggedIn] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const started = useRef(false);
  const handOver = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(handOver.current), []);
  const onDone = useRef(onVerificationComplete);
  onDone.current = onVerificationComplete;

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    const failed = t('auth:verifyEmail.failed', 'Email verification failed. Please try again.');
    verifyEmail(token)
      .then((result) => {
        if (!result.success) return setError(result.message || failed);
        const signedIn = !!result.accessToken;
        setIsAutoLoggedIn(signedIn);
        setSuccess(true);
        handOver.current = setTimeout(() => {
          if (onDone.current) onDone.current();
          else window.location.href = signedIn ? '/' : '/login';
        }, 3000);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : failed))
      .finally(() => setIsVerifying(false));
  }, [token, t]);

  const resend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail) return setError(t('auth:verifyEmail.enterEmail', 'Please enter your email address'));
    setResendLoading(true);
    setError(null);
    try {
      await resendVerificationEmail(resendEmail);
      setResendSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth:verifyEmail.resendFailed', 'Failed to resend verification email. Please try again.'));
    } finally {
      setResendLoading(false);
    }
  };

  const tryAnotherEmail = () => {
    setResendSuccess(false);
    setResendEmail('');
  };

  return { isVerifying, error, success, isAutoLoggedIn, resendEmail, setResendEmail, resendSuccess, resendLoading, resend, tryAnotherEmail };
}
