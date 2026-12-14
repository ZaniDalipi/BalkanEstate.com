import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The accepted payment methods (paid plans only). */
const PaymentMethodBadges: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { finalPrice } = m;
  return (
    <>
      {/* Accepted Payment Methods */}
      {finalPrice > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 py-2">
          {/* Card */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg">
            <SoftIcon name="creditCard" className="w-5 h-5" />
            <span className="text-xs text-neutral-600 font-medium">{t('payment:ui.paymentWindow.card', 'Card')}</span>
          </div>
          {/* Google Pay */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
              <path d="M12.24 10.285V14.4h5.92c-.24 1.54-1.77 4.5-5.92 4.5-3.56 0-6.47-2.95-6.47-6.58s2.91-6.58 6.47-6.58c2.03 0 3.39.86 4.17 1.61l2.84-2.73C17.46 3.09 15.1 2 12.24 2 6.73 2 2.24 6.48 2.24 12s4.49 10 10 10c5.77 0 9.6-4.06 9.6-9.77 0-.66-.07-1.16-.16-1.66h-9.44z" fill="#4285F4"/>
            </svg>
            <span className="text-xs text-neutral-600 font-medium">{t('payment:ui.paymentWindow.googlePay', 'Google Pay')}</span>
          </div>
          {/* Apple Pay */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
            </svg>
            <span className="text-xs text-neutral-600 font-medium">{t('payment:ui.paymentWindow.applePay', 'Apple Pay')}</span>
          </div>
          {/* Bank Transfer */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-50 border border-neutral-200 rounded-lg">
            <SoftIcon name="landmark" className="w-5 h-5" />
            <span className="text-xs text-neutral-600 font-medium">{t('payment:ui.paymentWindow.bank', 'Bank')}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default PaymentMethodBadges;
