import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The payment went through. */
const CheckoutSuccessView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { onClose, planName } = m;
  return (
    <div className="text-center py-8">
      {/* Success Animation */}
      <SoftIcon name="check" className="w-24 h-24 mx-auto mb-6 animate-bounce" />

      <h2 className="text-2xl sm:text-3xl font-bold text-neutral-800 mb-3">
        {t('payment:success.title')}
      </h2>

      <p className="text-base text-neutral-600 mb-6">
        {t('payment:success.message')}
      </p>

      {/* Plan activated info */}
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-left">
        <div className="flex items-center gap-3">
          <SoftIcon name="check" className="w-10 h-10 flex-shrink-0" />
          <div>
            <p className="font-semibold text-green-800">{planName}</p>
            <p className="text-sm text-green-600">{t('payment:success.nowActive')}</p>
          </div>
        </div>
      </div>

      {/* What's next */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-left">
        <p className="font-semibold text-blue-900 mb-2">{t('payment:success.whatsNext')}</p>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• {t('payment:success.premiumAccess')}</li>
          <li>• {t('payment:success.confirmationSent')}</li>
          <li>• {t('payment:success.subscriptionActive')}</li>
        </ul>
      </div>

      {/* Close button */}
      <button
        onClick={() => {
          onClose();
          // Refresh to update user subscription state
          window.location.reload();
        }}
        className="w-full py-4 px-6 rounded-xl font-bold text-lg shadow-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
      >
        {t('payment:success.continue')}
      </button>
    </div>
  );
};

export default CheckoutSuccessView;
