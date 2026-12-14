import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, ArrowTopRightOnSquareIcon } from '@/constants';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** Pay (or activate for free), or cancel. */
const CheckoutActions: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { onClose, finalPrice, termsAccepted } = m;
  const handlePayment = m.submit.pay;
  const isProcessing = m.submit.isProcessing;
  return (
    <>
      {/* Payment Button */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handlePayment();
        }}
        disabled={isProcessing || !termsAccepted}
        className={`w-full py-3 sm:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl font-bold text-sm sm:text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-1.5 sm:gap-2 ${
          finalPrice === 0 || finalPrice < 0.01
            ? 'bg-gradient-to-r from-green-500 to-green-600 text-white'
            : 'bg-gradient-to-r from-primary to-primary-dark text-white'
        }`}
      >
        {isProcessing ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-white border-t-transparent"></div>
            <span className="text-xs sm:text-base">{finalPrice === 0 || finalPrice < 0.01 ? t('payment:checkout.activating') : t('payment:checkout.redirecting')}</span>
          </>
        ) : (
          <>
            <span>{finalPrice === 0 || finalPrice < 0.01 ? t('payment:checkout.activateFreeSubscription') : t('payment:checkout.continueToPayment')}</span>
            {finalPrice === 0 || finalPrice < 0.01 ? (
              <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <ArrowTopRightOnSquareIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </>
        )}
      </button>

      {/* Cancel */}
      <button
        onClick={onClose}
        disabled={isProcessing}
        className="w-full py-2 sm:py-3 text-neutral-600 hover:text-neutral-800 font-medium text-sm sm:text-base transition-colors disabled:opacity-50"
      >
        {t('common:cancel')}
      </button>
    </>
  );
};

export default CheckoutActions;
