import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Paying online is coming soon: the methods that will be offered. */
const SelfPaymentCard: React.FC = () => {
  const { t } = useTranslation(['payment', 'common']);
  return (
    <div className="rounded-lg sm:rounded-xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4">
      <div className="flex items-center gap-2 sm:gap-3 mb-2">
        <SoftIcon name="creditCard" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
        <div>
          <p className="text-sm sm:text-base font-semibold text-neutral-800">{t('payment:comingSoon.selfServicePayment')}</p>
          <p className="text-[10px] sm:text-xs text-neutral-500">{t('payment:comingSoon.launchingSoon')}</p>
        </div>
      </div>
      {/* Payment method badges */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-neutral-200 rounded text-[10px] sm:text-xs text-neutral-600 font-medium">
          <SoftIcon name="creditCard" className="w-4 h-4" /> {t('payment:ui.paymentWindow.card', 'Card')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-neutral-200 rounded text-[10px] sm:text-xs text-neutral-600 font-medium">
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none"><path d="M12.24 10.285V14.4h5.92c-.24 1.54-1.77 4.5-5.92 4.5-3.56 0-6.47-2.95-6.47-6.58s2.91-6.58 6.47-6.58c2.03 0 3.39.86 4.17 1.61l2.84-2.73C17.46 3.09 15.1 2 12.24 2 6.73 2 2.24 6.48 2.24 12s4.49 10 10 10c5.77 0 9.6-4.06 9.6-9.77 0-.66-.07-1.16-.16-1.66h-9.44z" fill="#4285F4"/></svg>
          {t('payment:ui.paymentWindow.googlePay', 'Google Pay')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-neutral-200 rounded text-[10px] sm:text-xs text-neutral-600 font-medium">
          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
          {t('payment:ui.paymentWindow.applePay', 'Apple Pay')}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-neutral-200 rounded text-[10px] sm:text-xs text-neutral-600 font-medium">
          <SoftIcon name="landmark" className="w-4 h-4" />
          {t('payment:ui.paymentWindow.bank', 'Bank')}
        </span>
      </div>
      <div className="flex items-center gap-2 px-2 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
        <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse flex-shrink-0"></span>
        <p className="text-[10px] sm:text-xs text-amber-700 font-medium">{t('payment:comingSoon.integrationInProgress')}</p>
      </div>
    </div>
  );
};

export default SelfPaymentCard;
