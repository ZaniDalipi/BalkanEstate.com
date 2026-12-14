import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** Auto-renewal, the payment method and cancelling. */
const SubscriptionSettings: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscription, subscriptionDetails, actionError, togglingAutoRenew, handleToggleAutoRenewal, setShowCancelModal, formatDate } = m;
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
      <h3 className="text-lg font-bold text-neutral-800 mb-4 flex items-center gap-2">
        <SoftIcon name="gear" className="w-6 h-6" />
        {t('management.settings', 'Subscription Settings')}
      </h3>

      {/* Error message */}
      {actionError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {actionError}
        </div>
      )}

      <div className="space-y-4">
        {/* Auto-Renew Toggle - Mobile friendly layout */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-neutral-100 gap-3">
          <div className="flex-1">
            <p className="font-medium text-neutral-800">{t('management.autoRenewal', 'Auto-Renewal')}</p>
            <p className="text-sm text-neutral-500">
              {subscriptionDetails.autoRenewing
                ? t('management.renewsOn', { date: formatDate(subscriptionDetails.renewalDate), defaultValue: 'Renews on {{date}}' })
                : t('management.expiresOn', { date: formatDate(subscriptionDetails.expirationDate), defaultValue: 'Expires on {{date}}' })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium ${subscriptionDetails.autoRenewing ? 'text-green-600' : 'text-neutral-500'}`}>
              {subscriptionDetails.autoRenewing ? t('management.on', 'ON') : t('management.off', 'OFF')}
            </span>
            <button
              onClick={handleToggleAutoRenewal}
              disabled={togglingAutoRenew}
              className={`relative inline-flex h-7 w-14 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                subscriptionDetails.autoRenewing
                  ? 'bg-green-500 focus:ring-green-500'
                  : 'bg-neutral-300 focus:ring-neutral-400'
              } ${togglingAutoRenew ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              role="switch"
              aria-checked={subscriptionDetails.autoRenewing}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                  subscriptionDetails.autoRenewing ? 'translate-x-8' : 'translate-x-1'
                }`}
              />
              {togglingAutoRenew && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Payment Method Info - Mobile friendly */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-neutral-100 gap-2">
          <div>
            <p className="font-medium text-neutral-800">{t('management.paymentSource', 'Payment Source')}</p>
            <p className="text-sm text-neutral-500 capitalize">{t('management.storePayment', { store: subscription.store || t('management.web', 'Web'), defaultValue: '{{store}} Payment' })}</p>
          </div>
          <span className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 capitalize w-fit">
            {subscription.store || t('management.web', 'Web')}
          </span>
        </div>

        {/* Cancel Subscription - Mobile friendly */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 gap-3">
          <div>
            <p className="font-medium text-neutral-800">{t('management.cancelSubscription', 'Cancel Subscription')}</p>
            <p className="text-sm text-neutral-500">
              {t('management.keepAccessUntil', { date: formatDate(subscriptionDetails.expirationDate), defaultValue: "You'll keep access until {{date}}" })}
            </p>
          </div>
          <button
            onClick={() => setShowCancelModal(true)}
            className="px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors border border-red-200 sm:border-0 text-center"
          >
            {t('management.cancelPlan', 'Cancel Plan')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SubscriptionSettings;
