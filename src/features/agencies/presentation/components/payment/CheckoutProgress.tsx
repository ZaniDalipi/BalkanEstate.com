import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** Details done, payment now, confirmation next. */
const CheckoutProgress: React.FC = () => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
    <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 border border-neutral-100">
      <div className="flex items-center justify-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-white ring-2 ring-green-500 flex items-center justify-center">
            <SoftIcon name="check" className="w-7 h-7" />
          </div>
          <span className="text-sm font-medium text-green-600">{t('payment.steps.details', 'Agency Details')}</span>
        </div>
        <div className="w-12 h-1 bg-green-500 rounded-full" />
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-white ring-2 ring-amber-500 flex items-center justify-center">
            <SoftIcon name="creditCard" className="w-7 h-7" />
          </div>
          <span className="text-sm font-medium text-amber-600">{t('payment.steps.payment', 'Payment')}</span>
        </div>
        <div className="w-12 h-1 bg-neutral-200 rounded-full" />
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center">
            <SoftIcon name="building" className="w-7 h-7 grayscale opacity-50" />
          </div>
          <span className="text-sm font-medium text-neutral-400">{t('payment.steps.confirmation', 'Confirmation')}</span>
        </div>
      </div>
    </div>
  </div>
  );
};

export default CheckoutProgress;
