import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { ArrowLeftIcon } from '@/constants';

/** The page's title band: back to the account, and whether Enterprise is already active. */
const CreateAgencyHero: React.FC<{ canSkipPayment: boolean; onBack: () => void }> = ({ canSkipPayment, onBack }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 py-12 sm:py-16 landscape:py-6">
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="agency-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#agency-grid)" />
        </svg>
      </div>

      <div className="absolute top-10 left-[10%] w-72 h-72 bg-amber-500/20 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-10 right-[10%] w-96 h-96 bg-orange-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          <span>{t('create.backToAccount', 'Back to Account')}</span>
        </button>

        <div className="w-20 h-20 bg-white/95 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
          <SoftIcon name="building" className="w-16 h-16" />
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mb-4 landscape:text-2xl">
          {t('create.title', 'Create Your Agency')}
        </h1>
        <p className="text-lg text-white/70 max-w-2xl mx-auto">
          {t('create.subtitle', 'Set up your agency profile to showcase your team and properties')}
        </p>

        {canSkipPayment && (
          <div className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-green-500/20 backdrop-blur-sm rounded-full text-green-300 border border-green-500/30">
            <SoftIcon name="check" className="w-6 h-6 flex-shrink-0" />
            <span className="font-medium">{t('create.enterpriseActive', 'Enterprise Subscription Active')}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateAgencyHero;
