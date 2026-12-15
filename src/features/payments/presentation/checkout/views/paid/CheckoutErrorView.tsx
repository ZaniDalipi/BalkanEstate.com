import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The payment could not start: the reason, what to try, and a way back. */
const CheckoutErrorView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { onClose, errorMessage, dismissError } = m;
  return (
    <div className="text-center py-6 sm:py-8">
      <SoftIcon name="warning" className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4" />
      <h2 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-2">
        {t('payment:errors.title')}
      </h2>
      <p className="text-sm sm:text-base text-neutral-600 mb-4 px-4">
        {errorMessage}
      </p>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 mb-4 mx-4 text-left">
        <p className="text-xs sm:text-sm text-amber-800">
          <strong>{t('payment:errors.whatToDo')}</strong>
        </p>
        <ul className="text-xs sm:text-sm text-amber-700 mt-2 space-y-1 list-disc list-inside">
          <li>{t('payment:errors.checkConnection')}</li>
          <li>{t('payment:errors.tryAgain')}</li>
          <li>{t('payment:errors.contactSupport')}</li>
        </ul>
      </div>
      <div className="flex gap-3 justify-center">
        <button
          onClick={() => dismissError()}
          className="px-6 py-2.5 bg-primary text-white rounded-lg font-medium text-sm hover:bg-primary-dark transition-colors"
        >
          {t('common:tryAgain')}
        </button>
        <button
          onClick={onClose}
          className="px-6 py-2.5 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm hover:bg-neutral-50 transition-colors"
        >
          {t('common:close')}
        </button>
      </div>
    </div>
  );
};

export default CheckoutErrorView;
