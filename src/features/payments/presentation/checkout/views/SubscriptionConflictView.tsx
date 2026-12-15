import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/components/shared/Modal';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { PaymentWindowModel } from '../hooks/usePaymentWindow';

/** The plan is already active, or a yearly plan would be swapped for the monthly one: manage it instead. */
const SubscriptionConflictView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => {
  const { t } = useTranslation(['payment', 'common']);
  const { isOpen, onClose, currentUser } = m;
  const subscriptionCheck = m.conflict;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="" fullScreenOnMobile>
      <div className="max-w-md mx-auto">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center pb-4 border-b border-neutral-200">
            <SoftIcon name="check" className="w-20 h-20 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-neutral-800 mb-2">
              {subscriptionCheck.isSamePlan ? t('payment:subscription.alreadySubscribed') : t('payment:subscription.subscriptionActive')}
            </h2>
            <p className="text-sm text-neutral-500">
              {t(subscriptionCheck.messageKey)}
            </p>
          </div>

          {/* Current Subscription Info */}
          <div className="rounded-xl p-6 border bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm text-neutral-500 mb-1">{t('payment:subscription.currentPlan')}</p>
                <h3 className="text-lg font-bold text-neutral-800">
                  {currentUser?.subscriptionProductName || currentUser?.subscriptionPlan || t('payment:ui.paymentWindow.pro', 'Pro')}
                </h3>
                <p className="text-sm text-green-600 font-medium mt-1">
                  {currentUser?.subscriptionStatus === 'active' ? t('payment:subscription.active') : currentUser?.subscriptionStatus}
                </p>
              </div>
              {currentUser?.subscriptionExpiresAt && (
                <div className="text-right">
                  <p className="text-xs text-neutral-500">{t('payment:subscription.renewsOn')}</p>
                  <p className="text-sm font-medium text-neutral-700">
                    {new Date(currentUser.subscriptionExpiresAt).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Info Message */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <SoftIcon name="info" className="w-7 h-7 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-900 mb-1">
                  {subscriptionCheck.isDowngrade ? t('payment:subscription.wantToSwitch') : t('payment:subscription.manageYourSubscription')}
                </p>
                <p className="text-xs text-blue-700 leading-relaxed">
                  {subscriptionCheck.isDowngrade
                    ? t('payment:subscription.switchToMonthlyInfo')
                    : t('payment:subscription.manageInfo')}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(paths.account('subscription'));
            }}
            className="w-full py-4 px-6 rounded-xl font-bold text-lg shadow-lg bg-gradient-to-r from-primary to-primary-dark text-white hover:shadow-xl transform hover:-translate-y-0.5 transition-all"
          >
            {t('payment:subscription.manageSubscription')}
          </button>

          <button
            onClick={onClose}
            className="w-full py-3 text-neutral-600 hover:text-neutral-800 font-medium transition-colors"
          >
            {t('common:close')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default SubscriptionConflictView;
