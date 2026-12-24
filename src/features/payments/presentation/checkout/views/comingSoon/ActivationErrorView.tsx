import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/src/shared/components/classic/Modal';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The free activation failed: the reason, what to try, and a way back. */
const ActivationErrorView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { isOpen, onClose, errorMessage, dismissError } = m;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" fullScreenOnMobile>
      <div className="max-w-md mx-auto text-center py-4 sm:py-6">
        <SoftIcon name="warning" className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4" />
        <h2 className="text-lg sm:text-xl font-bold text-neutral-800 mb-2">{t('payment:ui.paymentWindow.activationFailed', 'Activation Failed')}</h2>
        <p className="text-sm text-neutral-600 mb-2 px-2">{errorMessage}</p>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 sm:p-4 mb-5 text-left">
          <p className="text-xs sm:text-sm text-amber-800 font-semibold mb-1">{t('payment:ui.paymentWindow.whatYouCanDo', 'What you can do:')}</p>
          <ul className="text-xs sm:text-sm text-amber-700 space-y-1 list-disc list-inside">
            <li>{t('payment:ui.paymentWindow.checkYourInternetConnection', 'Check your internet connection')}</li>
            <li>{t('payment:ui.paymentWindow.makeSureTheCouponCode', 'Make sure the coupon code is valid')}</li>
            <li>{t('payment:ui.paymentWindow.tryAgainInAFew', 'Try again in a few moments')}</li>
            <li>{t('payment:ui.paymentWindow.contactSupportIfTheIssue', 'Contact support if the issue persists')}</li>
          </ul>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => dismissError()}
            className="px-5 sm:px-6 py-2.5 bg-primary text-white rounded-lg font-medium text-sm hover:bg-primary-dark transition-colors"
          >
            {t('payment:ui.paymentWindow.tryAgain', 'Try Again')}
          </button>
          <button
            onClick={onClose}
            className="px-5 sm:px-6 py-2.5 border border-neutral-300 text-neutral-700 rounded-lg font-medium text-sm hover:bg-neutral-50 transition-colors"
          >
            {t('payment:ui.paymentWindow.close', 'Close')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ActivationErrorView;
