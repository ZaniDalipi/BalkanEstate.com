import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';

/** The checkout page's title band, with the way back to the details. */
const CheckoutHero: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
  <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 py-12 sm:py-16 landscape:py-6">
    <div className="absolute inset-0 opacity-10">
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="payment-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#payment-grid)" />
      </svg>
    </div>

    <div className="absolute top-10 left-[10%] w-72 h-72 bg-green-500/20 rounded-full blur-3xl animate-pulse" />
    <div className="absolute bottom-10 right-[10%] w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />

    <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeftIcon className="w-5 h-5" />
        <span>{t('payment.backToDetails', 'Back to Agency Details')}</span>
      </button>

      <div className="w-20 h-20 bg-white/95 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
        <SoftIcon name="creditCard" className="w-16 h-16" />
      </div>

      <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white mb-4 landscape:text-2xl">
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
