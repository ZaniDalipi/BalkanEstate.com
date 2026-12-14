import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** The plan ends at the end of the period; keep it instead. */
const PendingCancellationNotice: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails, restoring, handleRestoreSubscription, formatDate } = m;
  return (
    <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <SoftIcon name="warning" className="w-9 h-9 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-semibold text-orange-900">{t('management.cancelPending', 'Subscription Cancellation Pending')}</h4>
          <p className="text-sm text-orange-700 mt-1">
            {t('management.cancelPendingDesc', { date: formatDate(subscriptionDetails.expirationDate), defaultValue: "Your subscription will be cancelled at the end of your billing period on {{date}}. You'll continue to have access to all features until then." })}
          </p>
          <button
            onClick={handleRestoreSubscription}
            disabled={restoring}
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
          >
            {restoring ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {t('management.restoring', 'Restoring...')}
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {t('management.keepSubscription', 'Keep My Subscription')}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PendingCancellationNotice;
