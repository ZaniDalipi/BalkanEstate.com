import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** Cancel at the end of the period, cancel now with a refund, or keep the plan. */
const CancelDialogActions: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails, setActionError, setShowCancelModal, cancelling, handleCancelSubscription } = m;
  return (
    <div className="flex flex-col gap-3">
      {/* For paid subscriptions, show two cancel options */}
      {!subscriptionDetails?.isCoupon && subscriptionDetails && subscriptionDetails.remainingValue > 0 ? (
        <>
          <button
            onClick={handleCancelSubscription}
            disabled={cancelling}
            className="w-full py-2.5 rounded-lg font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 transition-colors disabled:opacity-50 text-sm"
          >
            {t('management.cancelModal.cancelAtEnd', 'Cancel at end of billing period')}
          </button>
          <button
            onClick={() => {
              // Cancel with refund - would trigger refund process
              handleCancelSubscription();
            }}
            disabled={cancelling}
            className="w-full py-2.5 rounded-lg font-bold text-white bg-green-600 hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {cancelling ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {t('management.cancelModal.processing', 'Processing...')}
              </>
            ) : (
              <>
                {t('management.cancelModal.cancelNowWithRefund', { amount: subscriptionDetails.remainingValue.toFixed(2), defaultValue: 'Cancel now & get €{{amount}} refund' })}
              </>
            )}
          </button>
        </>
      ) : (
        <button
          onClick={handleCancelSubscription}
          disabled={cancelling}
          className={`w-full py-2.5 rounded-lg font-bold text-white ${subscriptionDetails?.isCoupon ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-red-600 hover:bg-red-700'} transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
        >
          {cancelling ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t('management.cancelModal.cancellingAction', 'Cancelling...')}
            </>
          ) : (
            subscriptionDetails?.isCoupon ? t('management.cancelModal.yesCancelAutoRenewal', 'Yes, Cancel Auto-Renewal') : t('management.cancelModal.yesCancel', 'Yes, Cancel')
          )}
        </button>
      )}
      <button
        onClick={() => {
          setShowCancelModal(false);
          setActionError(null);
        }}
        className="w-full py-2.5 rounded-lg font-semibold text-neutral-600 hover:text-neutral-800 hover:bg-neutral-50 transition-colors"
      >
        {subscriptionDetails?.isCoupon ? t('management.cancelModal.keepAutoRenewal', 'Keep Auto-Renewal') : t('management.cancelModal.keepSub', 'Keep Subscription')}
      </button>
    </div>
  );
};

export default CancelDialogActions;
