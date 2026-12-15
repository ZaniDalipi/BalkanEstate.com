import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/shared/Modal';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PaymentWindowModel } from '../hooks/usePaymentWindow';

/** Waiting for the provider to confirm the payment made in its window. */
const PollingView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { isOpen, onClose, planName, planInterval, finalPrice } = m;
  const pollingMessage = m.polling.pollingMessage;
  return (
    <Modal isOpen={isOpen} onClose={() => {}} title="" fullScreenOnMobile>
      <div className="max-w-md mx-auto">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center pb-4 border-b border-neutral-200">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-white border-t-transparent"></div>
            </div>
            <h2 className="text-2xl font-bold text-neutral-800 mb-2">
              {t('payment:inProgress.title')}
            </h2>
            <p className="text-sm text-neutral-500">
              {pollingMessage || t('payment:inProgress.description')}
            </p>
          </div>

          {/* Plan Summary */}
          <div className="rounded-xl p-6 border bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-neutral-800">{planName}</h3>
                <p className="text-sm text-neutral-500 capitalize">
                  {planInterval === 'year' ? t('payment:checkout.billedYearly') : t('payment:checkout.billedMonthly')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-primary">€{finalPrice.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex gap-3">
              <SoftIcon name="clock" className="w-7 h-7 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900 mb-1">
                  {t('payment:inProgress.waitingTitle')}
                </p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  {t('payment:inProgress.waitingMessage')}
                </p>
              </div>
            </div>
          </div>

          {/* Auto-renewal notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <SoftIcon name="creditCard" className="w-7 h-7 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-900 mb-1">
                  {t('payment:inProgress.subscriptionInfo')}
                </p>
                <ul className="text-xs text-blue-700 leading-relaxed space-y-1">
                  <li>• {t('payment:inProgress.autoRenewal')}</li>
                  <li>• {t('payment:inProgress.renewalReminder')}</li>
                  <li>• {t('payment:inProgress.cancelAnytime')}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Cancel Button */}
          <button
            onClick={() => {
              m.polling.cancel();
              onClose();
            }}
            className="w-full py-3 text-neutral-600 hover:text-neutral-800 font-medium transition-colors border border-neutral-300 rounded-xl hover:bg-neutral-50"
          >
            {t('payment:inProgress.cancel')}
          </button>

          {/* Help text */}
          <p className="text-xs text-center text-neutral-400">
            {t('payment:inProgress.helpText')}
          </p>
        </div>
      </div>
    </Modal>
  );
};

export default PollingView;
