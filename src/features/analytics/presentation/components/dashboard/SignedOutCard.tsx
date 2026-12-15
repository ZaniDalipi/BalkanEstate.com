import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Shown to a visitor: analytics need an account. */
const SignedOutCard: React.FC<{ onSignIn: () => void }> = ({ onSignIn }) => {
  const { t } = useTranslation(['analytics', 'common']);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative text-center bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8 max-w-sm w-full">
        <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
          <SoftIcon name="chart" className="h-12 w-12" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">{t('analytics:signInRequired')}</h2>
        <p className="text-white/60 text-sm mb-6">
          {t('analytics:signInMessage')}
        </p>
        <button
          onClick={onSignIn}
          className="w-full px-6 py-3.5 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-semibold rounded-xl hover:from-purple-600 hover:to-blue-600 transition-all shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40"
        >
          {t('analytics:signIn')}
        </button>
      </div>
    </div>
  );
};

export default SignedOutCard;
