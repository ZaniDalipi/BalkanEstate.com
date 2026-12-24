import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { ArrowLeftIcon } from '@/src/shared/icons';

/** The page's title band: back to the account, and whether Enterprise is already active. */
const CreateAgencyHero: React.FC<{ canSkipPayment: boolean; onBack: () => void }> = ({ canSkipPayment, onBack }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  return (
    <div className="relative overflow-hidden bg-slate-900 py-12 sm:py-16 landscape:py-6">


      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeftIcon className="w-5 h-5" />
          <span>{t('create.backToAccount', 'Back to Account')}</span>
        </button>

        <div className="w-20 h-20 bg-white/95 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <SoftIcon name="building" className="w-16 h-16" />
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 landscape:text-2xl">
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
