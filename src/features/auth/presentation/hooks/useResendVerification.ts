import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resendVerificationEmail } from '../../data/authApi';

const COOLDOWN_SECONDS = 60;

/** Resending the verification email, then waiting a minute before the next one. */
export function useResendVerification(email: string) {
  const { t } = useTranslation(['auth']);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const resend = async () => {
    if (cooldown > 0) return;
    setIsResending(true);
    setError(null);
    setResendSuccess(false);
    try {
      await resendVerificationEmail(email);
      setResendSuccess(true);
      setCooldown(COOLDOWN_SECONDS);
      clearInterval(timer.current);
      timer.current = setInterval(() => {
        setCooldown((left) => {
          if (left <= 1) {
            clearInterval(timer.current);
            return 0;
          }
          return left - 1;
        });
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('auth:verifyEmail.resendFailed', 'Failed to resend verification email. Please try again.'));
    } finally {
      setIsResending(false);
    }
  };

  return { isResending, resendSuccess, error, cooldown, resend };
}
