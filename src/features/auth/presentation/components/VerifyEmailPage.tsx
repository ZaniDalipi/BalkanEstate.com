import React from 'react';
import { useTranslation } from 'react-i18next';
import AuthCard from './AuthCard';
import { FailedBadge, ResentView, VerifiedView, VerifyingView } from './verify-email/VerifyEmailViews';
import { useVerifyEmail } from './verify-email/useVerifyEmail';

interface VerifyEmailPageProps {
  onVerificationComplete?: () => void;
}

/** The page the emailed verification link opens. */
const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({ onVerificationComplete }) => {
  const { t } = useTranslation(['auth']);
  const v = useVerifyEmail(onVerificationComplete);

  if (v.isVerifying) return <AuthCard><VerifyingView /></AuthCard>;
  if (v.success) return <AuthCard><VerifiedView signedIn={v.isAutoLoggedIn} /></AuthCard>;
  if (v.resendSuccess) return <AuthCard><ResentView email={v.resendEmail} onTryAnother={v.tryAnotherEmail} /></AuthCard>;

  return (
    <AuthCard>
      <div className="text-center mb-6">
        <FailedBadge />
        <h3 className="text-xl font-bold text-gray-900 mb-2">{t('auth:verifyEmail.errorTitle', 'Verification Failed')}</h3>
        {v.error && <p role="alert" className="text-red-600 text-sm mb-4">{v.error}</p>}
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h4 className="text-lg font-semibold text-gray-900 mb-4 text-center">
          {t('auth:verifyEmail.resendTitle', 'Resend Verification Email')}
        </h4>
        <form onSubmit={v.resend} className="space-y-4">
          <div className="relative">
            <input
              type="email"
              id="resendEmail"
              value={v.resendEmail}
              onChange={(e) => v.setResendEmail(e.target.value)}
              className="peer w-full px-4 pt-6 pb-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder=" "
              required
            />
            <label
              htmlFor="resendEmail"
              className="absolute left-4 top-2 text-xs text-neutral-500 transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-4 peer-focus:top-2 peer-focus:text-xs"
            >
              {t('auth:verifyEmail.emailLabel', 'Email Address')}
            </label>
          </div>

          <button
            type="submit"
            disabled={v.resendLoading}
            className="w-full py-3 px-4 rounded-lg shadow-sm text-lg font-bold text-white bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {v.resendLoading ? t('auth:verifyEmail.sending', 'Sending...') : t('auth:verifyEmail.resendButton', 'Resend Verification Email')}
          </button>
        </form>
      </div>

      <div className="mt-6 text-center">
        <a href="/" className="text-sm font-semibold text-primary hover:underline">
          {t('auth:verifyEmail.backToHome', 'Back to Home')}
        </a>
      </div>
    </AuthCard>
  );
};

export default VerifyEmailPage;
