import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/shared/Modal';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';

/** The free plan is active. */
const ActivationSuccessView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { isOpen, onClose, planName } = m;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" fullScreenOnMobile>
      <div className="text-center py-4 sm:py-8">
        <SoftIcon name="check" className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-4 sm:mb-6 animate-bounce" />
        <h2 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-2 sm:mb-3">
          {t('payment:ui.paymentWindow.subscriptionActivated', 'Subscription Activated!')}
        </h2>
        <p className="text-sm sm:text-base text-neutral-600 mb-4 sm:mb-6">
          {t('payment:ui.paymentWindow.yourFreeSubscriptionHasBeen', 'Your free subscription has been successfully activated.')}
        </p>
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4 sm:mb-6 text-left">
          <div className="flex items-center gap-3">
            <SoftIcon name="check" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
            <div>
              <p className="font-semibold text-green-800 text-sm sm:text-base">{planName}</p>
              <p className="text-xs sm:text-sm text-green-600">{t('payment:ui.paymentWindow.nowActiveOnYourAccount', 'Now active on your account')}</p>
            </div>
          </div>
        </div>
        <button
          onClick={() => { onClose(); window.location.reload(); }}
          className="w-full py-3 sm:py-4 px-6 rounded-xl font-bold text-sm sm:text-lg shadow-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
        >
          {t('payment:ui.paymentWindow.continueToDashboard', 'Continue to Dashboard')}
        </button>
      </div>
    </Modal>
  );
};

export default ActivationSuccessView;
