import React from 'react';
import { useTranslation } from 'react-i18next';
import { StillInAgency } from '@/src/features/my-plan';
import { productLabel } from '../../domain/productLabels';
import type { ExpiryCheckResult } from '../../domain/subscriptionTypes';

interface Props {
  expiryInfo: ExpiryCheckResult;
  expiryStr: string;
  /** Set for somebody in an agency: their place there is shown as well. */
  memberId?: string;
  isFinalPhase: boolean;
  loadingProduct: boolean;
  onDismiss: () => void;
  onDismissFinal: () => void;
  onReactivate: () => void;
}

/** The plan has expired: what was lost, maybe later (or no thanks, the last time), or reactivate. */
const ExpiredDialog: React.FC<Props> = ({ expiryInfo, expiryStr, memberId, isFinalPhase, loadingProduct, onDismiss, onDismissFinal, onReactivate }) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-lg w-full max-w-md dialog-fit animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="bg-red-500 px-6 py-5 text-center">
          <h2 className="text-xl font-bold text-white">{t('subscription:ui.subscriptionExpiryModals.yourSubscriptionHasExpired', 'Your Subscription Has Expired')}</h2>
          <p className="text-red-100 text-sm mt-1">{t('subscription:ui.subscriptionExpiryModals.yourAccountHasBeenDowngraded', 'Your account has been downgraded to the free plan')}</p>
        </div>
        <div className="px-6 py-5">
          <p className="text-gray-700 text-sm leading-relaxed mb-4">
            {t('subscription:ui.subscriptionExpiryModals.your', 'Your')}{' '}
            <span className="font-semibold">{productLabel(expiryInfo.productId)}</span>{' '}
            {t('subscription:ui.subscriptionExpiryModals.subscriptionExpiredOn', 'subscription expired on')} <span className="font-semibold">{expiryStr}</span>{t('subscription:ui.subscriptionExpiryModals.reactivateNowToInstantlyRestore', '. Reactivate now to instantly restore all your premium features.')}
          </p>
          {memberId && <StillInAgency userId={memberId} />}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 text-sm text-red-700">
            <p className="font-semibold mb-2">{t('subscription:ui.subscriptionExpiryModals.youNoLongerHaveAccess', 'You no longer have access to:')}</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>{t('subscription:ui.subscriptionExpiryModals.increasedPropertyListingLimits', 'Increased property listing limits')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.monthlyPromotionCoupons', 'Monthly promotion coupons')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.aiMessagesMarketInsights', 'AI messages & market insights')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.priorityNotifications', 'Priority notifications')}</li>
            </ul>
          </div>
          <div className="flex gap-3">
            <button
              onClick={isFinalPhase ? onDismissFinal : onDismiss}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              {isFinalPhase ? t('subscription:ui.subscriptionExpiryModals.noThanks', 'No, thanks') : t('subscription:ui.subscriptionExpiryModals.maybeLater', 'Maybe later')}
            </button>
            <button
              onClick={onReactivate}
              disabled={loadingProduct}
              className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-all shadow-md disabled:opacity-70"
            >
              {loadingProduct ? t('subscription:ui.subscriptionExpiryModals.loading', 'Loading…') : t('subscription:ui.subscriptionExpiryModals.reactivatePlan', 'Reactivate Plan →')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpiredDialog;
