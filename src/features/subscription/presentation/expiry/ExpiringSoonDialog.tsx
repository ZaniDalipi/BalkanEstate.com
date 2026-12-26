import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { productLabel } from '../../domain/productLabels';
import type { ExpiryCheckResult } from '../../domain/subscriptionTypes';
import ExpiryCountdown from './ExpiryCountdown';

interface Props {
  expiryInfo: ExpiryCheckResult;
  expiryStr: string;
  loadingProduct: boolean;
  onDismiss: () => void;
  onRenew: () => void;
  onReachedZero: () => void;
}

/** The plan expires within hours: the time left to the second, what will be lost, remind me later, or renew now. */
const ExpiringSoonDialog: React.FC<Props> = ({ expiryInfo, expiryStr, loadingProduct, onDismiss, onRenew, onReachedZero }) => {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onDismiss}
      />
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-lg w-full max-w-md dialog-fit animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="bg-amber-500 px-6 py-5 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-white/95 mb-3"><SoftIcon name="clock" className="w-10 h-10" /></div>
          <h2 className="text-xl font-bold text-white">{t('subscription:ui.subscriptionExpiryModals.subscriptionExpiringSoon', 'Subscription Expiring Soon')}</h2>
          <p className="text-white text-sm mt-1 mb-3">{t('subscription:management.timeRemaining', 'Time Remaining')}</p>
          <ExpiryCountdown expiresAt={expiryInfo.expirationDate} tone="warning" onReachedZero={onReachedZero} />
        </div>
        <div className="px-6 py-5">
          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed mb-4">
            {t('subscription:ui.subscriptionExpiryModals.your', 'Your')} <span className="font-semibold">{productLabel(expiryInfo.productId)}</span>{' '}
            {t('subscription:ui.subscriptionExpiryModals.subscriptionExpiresOn', 'subscription expires on')} <span className="font-semibold">{expiryStr}</span>{t('subscription:ui.subscriptionExpiryModals.afterThatYourAccountWill', '. After that, your account will be downgraded to the free plan.')}
          </p>
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4 mb-5 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-semibold mb-2">{t('subscription:ui.subscriptionExpiryModals.youLlLoseAccessTo', 'You\'ll lose access to:')}</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>{t('subscription:ui.subscriptionExpiryModals.increasedPropertyListingLimits', 'Increased property listing limits')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.monthlyPromotionCoupons', 'Monthly promotion coupons')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.aiMessagesMarketInsights', 'AI messages & market insights')}</li>
              <li>{t('subscription:ui.subscriptionExpiryModals.priorityNotifications', 'Priority notifications')}</li>
            </ul>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onDismiss}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {t('subscription:ui.subscriptionExpiryModals.remindMeLater', 'Remind me later')}
            </button>
            <button
              onClick={onRenew}
              disabled={loadingProduct}
              className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white text-sm font-semibold transition-all shadow-md disabled:opacity-70"
            >
              {loadingProduct ? t('subscription:ui.subscriptionExpiryModals.loading', 'Loading…') : t('subscription:ui.subscriptionExpiryModals.renewNow', 'Renew Now →')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpiringSoonDialog;
