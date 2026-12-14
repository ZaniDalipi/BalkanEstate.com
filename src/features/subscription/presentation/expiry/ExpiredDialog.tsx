import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { productLabel } from '../../domain/productLabels';
import type { ExpiryCheckResult } from '../../domain/subscriptionTypes';

interface Props {
  expiryInfo: ExpiryCheckResult;
  expiryStr: string;
  isFinalPhase: boolean;
  loadingProduct: boolean;
  onDismiss: () => void;
  onDismissFinal: () => void;
  onReactivate: () => void;
}

/** The plan has expired: what was lost, maybe later (or no thanks, the last time), or reactivate. */
const ExpiredDialog: React.FC<Props> = ({ expiryInfo, expiryStr, isFinalPhase, loadingProduct, onDismiss, onDismissFinal, onReactivate }) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md dialog-fit animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="bg-gradient-to-r from-red-500 to-rose-600 px-6 py-5 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white/95 mb-3"><SoftIcon name="bolt" className="w-10 h-10" /></div>
          <h2 className="text-xl font-bold text-white">{t('subscription:ui.subscriptionExpiryModals.yourSubscriptionHasExpired', 'Your Subscription Has Expired')}</h2>
          <p className="text-red-100 text-sm mt-1">{t('subscription:ui.subscriptionExpiryModals.yourAccountHasBeenDowngraded', 'Your account has been downgraded to the free plan')}</p>
        </div>
        <div className="px-6 py-5">
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed mb-4">
            {t('subscription:ui.subscriptionExpiryModals.your', 'Your')}{' '}
            <span className="font-semibold">{productLabel(expiryInfo.productId)}</span>{' '}
            {t('subscription:ui.subscriptionExpiryModals.subscriptionExpiredOn', 'subscription expired on')} <span className="font-semibold">{expiryStr}</span>{t('subscription:ui.subscriptionExpiryModals.reactivateNowToInstantlyRestore', '. Reactivate now to instantly restore all your premium features.')}
          </p>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4 mb-5 text-sm text-red-700 dark:text-red-300">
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
              className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {isFinalPhase ? t('subscription:ui.subscriptionExpiryModals.noThanks', 'No, thanks') : t('subscription:ui.subscriptionExpiryModals.maybeLater', 'Maybe later')}
            </button>
            <button
              onClick={onReactivate}
              disabled={loadingProduct}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white text-sm font-semibold hover:from-red-600 hover:to-rose-700 transition-all shadow-md disabled:opacity-70"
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
