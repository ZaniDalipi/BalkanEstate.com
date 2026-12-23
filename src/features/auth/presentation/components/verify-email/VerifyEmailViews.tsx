import React from 'react';
import { useTranslation } from 'react-i18next';

const Badge: React.FC<{ tone: string; path: string }> = ({ tone, path }) => (
  <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full ${tone === 'green' ? 'bg-green-100' : tone === 'blue' ? 'bg-blue-100' : 'bg-red-100'} mb-4`}>
    <svg className={`h-8 w-8 ${tone === 'green' ? 'text-green-600' : tone === 'blue' ? 'text-blue-600' : 'text-red-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={path} />
    </svg>
  </div>
);

const CHECK = 'M5 13l4 4L19 7';
const ENVELOPE = 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';
export const WARNING = 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z';

export const VerifyingView: React.FC = () => {
  const { t } = useTranslation(['auth']);
  return (
    <div className="text-center">
      <div className="animate-spin mx-auto h-12 w-12 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{t('auth:verifyEmail.verifying', 'Verifying your email...')}</h3>
      <p className="text-gray-600">{t('auth:verifyEmail.pleaseWait', 'Please wait while we verify your email address.')}</p>
    </div>
  );
};

export const VerifiedView: React.FC<{ signedIn: boolean }> = ({ signedIn }) => {
  const { t } = useTranslation(['auth']);
  return (
    <div className="text-center">
      <Badge tone="green" path={CHECK} />
      <h3 className="text-2xl font-bold text-gray-900 mb-2">{t('auth:verifyEmail.successTitle', 'Email Verified!')}</h3>
      <p className="text-gray-600 mb-4">
        {t('auth:verifyEmail.successMessage', 'Your email has been successfully verified. You now have full access to all features.')}
      </p>
      <p className="text-sm text-gray-500">
        {signedIn
          ? t('auth:verifyEmail.redirecting', 'Redirecting you to the app...')
          : t('auth:verifyEmail.redirectingToLogin', 'Redirecting you to sign in...')}
      </p>
    </div>
  );
};

export const ResentView: React.FC<{ email: string; onTryAnother: () => void }> = ({ email, onTryAnother }) => {
  const { t } = useTranslation(['auth']);
  return (
    <div className="text-center">
      <Badge tone="blue" path={ENVELOPE} />
      <h3 className="text-2xl font-bold text-gray-900 mb-2">{t('auth:verifyEmail.checkEmail', 'Check Your Email')}</h3>
      <p className="text-gray-600 mb-4">
        {t('auth:verifyEmail.emailSent', { email, defaultValue: "We've sent a new verification email to {{email}}. Please check your inbox and spam folder." })}
      </p>
      <button onClick={onTryAnother} className="text-sm font-semibold text-primary hover:underline">
        {t('auth:verifyEmail.tryAgain', 'Try a different email')}
      </button>
    </div>
  );
};

export const FailedBadge: React.FC = () => <Badge tone="red" path={WARNING} />;
