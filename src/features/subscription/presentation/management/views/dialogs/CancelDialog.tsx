import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import CancelDialogBody from './CancelDialogBody';
import CancelDialogActions from './CancelDialogActions';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Cancel the plan? */
const CancelDialog: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails } = m;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="text-center mb-6">
          <SoftIcon name={subscriptionDetails?.isCoupon ? 'ticket' : 'warning'} className="w-16 h-16 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-neutral-800 mb-2">
            {subscriptionDetails?.isCoupon ? t('management.cancelFreeTrial', 'Cancel Free Trial?') : t('management.cancelSubscriptionQuestion', 'Cancel Subscription?')}
          </h3>
          <p className="text-neutral-600">
            {t('management.cancelConfirmMessage', { plan: subscriptionDetails?.currentPlan.name, type: subscriptionDetails?.isCoupon ? t('management.freeTrial', 'free trial').toLowerCase() : t('management.cancelSubscription', 'subscription').toLowerCase(), defaultValue: 'Are you sure you want to cancel your {{plan}} {{type}}?' })}
          </p>
        </div>

        <CancelDialogBody m={m} />

        <CancelDialogActions m={m} />
      </div>
    </div>
  );
};

export default CancelDialog;
