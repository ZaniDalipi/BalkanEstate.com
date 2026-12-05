import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Shown instead of the account when signed out, with a way to sign in. */
const SignedOutCard: React.FC<{ onSignIn: () => void }> = ({ onSignIn }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50/40 flex items-center justify-center px-4">
      <div className="bg-white/60 backdrop-blur-xl border border-white/50 rounded-3xl shadow-xl p-10 max-w-sm w-full text-center space-y-4">
        <SoftIcon name="bell" className="w-14 h-14 mx-auto" />
        <div>
          <h2 className="text-xl font-bold text-neutral-800">{t('account:mustBeLoggedIn', 'Sign in to continue')}</h2>
          <p className="text-sm text-neutral-500 mt-1">{t('account:loginToManagePrefs', 'Log in to manage your email and notification preferences.')}</p>
        </div>
        <button type="button" onClick={onSignIn} className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors">
          {t('account:signIn', 'Sign in')}
        </button>
      </div>
    </div>
  );
};

export default SignedOutCard;
