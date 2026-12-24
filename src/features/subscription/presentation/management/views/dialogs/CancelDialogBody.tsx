import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon, XCircleIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** What cancelling means (a coupon plan, or the refund for a paid one), and the error. */
const CancelDialogBody: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails, actionError, formatDate } = m;
  return (
    <>
      {/* Different content for coupon vs paid */}
      {subscriptionDetails?.isCoupon ? (
        // Coupon/free trial subscription - continues until expiration
        <div className="bg-yellow-50 rounded-xl p-4 mb-6 border border-yellow-200">
          <h4 className="text-sm font-semibold text-yellow-800 mb-2">{t('management.cancelModal.whatHappens', 'What happens when you cancel:')}</h4>
          <ul className="space-y-2 text-sm text-yellow-700">
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>{t('management.cancelModal.trialContinues', { date: formatDate(subscriptionDetails?.expirationDate || null), defaultValue: 'Your free trial continues until {{date}}' })}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>{t('management.cancelModal.keepPremium', "You'll keep all premium features until then")}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircleIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span>{t('management.cancelModal.noChargeAfter', "You won't be charged after the trial ends")}</span>
            </li>
            <li className="flex items-start gap-2">
              <XCircleIcon className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <span>{t('management.cancelModal.revertToFree', "After expiration, you'll revert to the free plan (3 listings max)")}</span>
            </li>
          </ul>
          <div className="mt-3 pt-3 border-t border-yellow-200">
            <p className="text-xs text-yellow-600">
              <span className="font-semibold">{t('subscription:ui.subscriptionManagement.note', 'Note:')}</span> {t('management.cancelModal.trialNote', "If you don't cancel, you'll automatically be subscribed to the paid plan at the end of your trial and your payment method will be charged.")}
            </p>
          </div>
        </div>
      ) : (
        // Paid subscription - offer refund
        <>
          <div className="bg-neutral-50 rounded-xl p-4 mb-4">
            <h4 className="text-sm font-semibold text-neutral-700 mb-2">{t('management.cancelModal.whatHappens', 'What happens when you cancel:')}</h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li className="flex items-start gap-2">
                <CheckCircleIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                <span>{t('management.cancelModal.keepAccessUntil', { date: formatDate(subscriptionDetails?.expirationDate || null), defaultValue: "You'll keep access until {{date}}" })}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                <span>{t('management.cancelModal.listingsActive', 'Your listings will remain active during this time')}</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircleIcon className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <span>{t('management.cancelModal.revertToFreePaid', "After that, you'll revert to the free plan (3 listings max)")}</span>
              </li>
            </ul>
          </div>

          {/* Refund information for paid subscriptions */}
          {subscriptionDetails && subscriptionDetails.remainingValue > 0 && (
            <div className="bg-green-50 rounded-xl p-4 mb-4 border border-green-200">
              <h4 className="text-sm font-semibold text-green-800 mb-2 flex items-center gap-2">
                <SoftIcon name="cash" className="w-5 h-5" />
                {t('management.cancelModal.refundAvailable', 'Refund Available')}
              </h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-green-700">
                  <span>{t('management.cancelModal.daysRemaining', 'Days remaining:')}</span>
                  <span className="font-medium">{t('management.cancelModal.daysRemainingValue', { remaining: subscriptionDetails.daysRemaining, total: subscriptionDetails.totalDays, defaultValue: '{{remaining}} of {{total}}' })}</span>
                </div>
                <div className="flex justify-between text-green-700">
                  <span>{t('management.cancelModal.proRatedRefund', 'Pro-rated refund:')}</span>
                  <span className="font-bold text-green-800">€{subscriptionDetails.remainingValue.toFixed(2)}</span>
                </div>
              </div>
              <p className="text-xs text-green-600 mt-2">
                {t('management.cancelModal.refundDesc', "If you cancel now and request a refund, we'll refund the unused portion of your subscription to your original payment method.")}
              </p>
            </div>
          )}
        </>
      )}

      {actionError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {actionError}
        </div>
      )}
    </>
  );
};

export default CancelDialogBody;
