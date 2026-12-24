import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

/** The checkout page's title band, with the way back to the details. */
const CheckoutHero: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
  <div className="relative overflow-hidden bg-slate-900 py-12 sm:py-16 landscape:py-6">


    <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeftIcon className="w-5 h-5" />
        <span>{t('payment.backToDetails', 'Back to Agency Details')}</span>
      </button>

      <div className="w-20 h-20 bg-white/95 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
        <SoftIcon name="creditCard" className="w-16 h-16" />
      </div>

      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 landscape:text-2xl">
        {t('payment.title', 'Complete Your Purchase')}
      </h1>
      <p className="text-lg text-white/70 max-w-2xl mx-auto">
        {t('payment.subtitle', 'Subscribe to Enterprise plan to create your agency')}
      </p>
    </div>
  </div>
  );
};

export default CheckoutHero;
