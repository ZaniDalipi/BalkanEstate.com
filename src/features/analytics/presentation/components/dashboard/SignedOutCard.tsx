import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Shown to a visitor: analytics need an account. */
const SignedOutCard: React.FC<{ onSignIn: () => void }> = ({ onSignIn }) => {
  const { t } = useTranslation(['analytics', 'common']);
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
      </div>

      <div className="relative text-center bg-white/10 backdrop-blur-md rounded-2xl shadow-lg border border-white/20 p-8 max-w-sm w-full">
        <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg ">
          <SoftIcon name="chart" className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">{t('analytics:signInRequired')}</h2>
        <p className="text-white/60 text-sm mb-6">
          {t('analytics:signInMessage')}
        </p>
        <button
          onClick={onSignIn}
          className="w-full px-6 py-3.5 bg-primary hover:bg-primary-dark text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-md "
        >
          {t('analytics:signIn')}
        </button>
      </div>
    </div>
  );
};

export default SignedOutCard;
