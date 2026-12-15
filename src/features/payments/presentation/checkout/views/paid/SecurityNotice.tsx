import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** Free activation, or a secure payment on the provider's page. */
const SecurityNotice: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { finalPrice } = m;
  return (
    <>
      {/* Security Notice */}
      {finalPrice === 0 || finalPrice < 0.01 ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4 flex gap-2 sm:gap-3">
          <SoftIcon name="check" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-semibold text-green-900 mb-0.5 sm:mb-1">{t('payment:checkout.freeSubscriptionActivated')}</p>
            <p className="text-[10px] sm:text-xs text-green-700 leading-relaxed">
              {t('payment:checkout.freeSubscriptionDescription')}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 flex gap-2 sm:gap-3">
          <SoftIcon name="lock" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-xs sm:text-sm font-semibold text-blue-900 mb-0.5 sm:mb-1">{t('payment:checkout.secureExternalPayment')}</p>
            <p className="text-[10px] sm:text-xs text-blue-700 leading-relaxed">
              {t('payment:checkout.secureExternalPaymentDescription')}
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export default SecurityNotice;
