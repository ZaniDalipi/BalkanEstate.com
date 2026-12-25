import React from 'react';
import { useTranslation } from 'react-i18next';

interface EmailTakenNoticeProps {
  id: string;
  onSignIn: () => void;
  onForgotPassword: () => void;
}

const ACTION = 'min-h-[44px] px-1 text-sm font-semibold text-primary hover:text-primary-dark underline underline-offset-2 transition-colors';

/** Under the email field when registering: this address has an account, and the ways into it. */
const EmailTakenNotice: React.FC<EmailTakenNoticeProps> = ({ id, onSignIn, onForgotPassword }) => {
  const { t } = useTranslation(['auth']);
  return (
    <div className="mt-2 px-3 pt-2.5 rounded-xl bg-red-50/80 border border-red-200/50">
      <p id={id} role="alert" className="text-sm text-red-600 font-medium">
        {t('auth:errors.emailExists', 'An account with this email already exists')}
      </p>
      <div className="flex flex-wrap gap-x-4">
        <button type="button" onClick={onSignIn} className={ACTION}>{t('auth:login.submit', 'Log In')}</button>
        <button type="button" onClick={onForgotPassword} className={ACTION}>{t('auth:login.forgotPassword', 'Forgot password?')}</button>
      </div>
    </div>
  );
};

export default EmailTakenNotice;
