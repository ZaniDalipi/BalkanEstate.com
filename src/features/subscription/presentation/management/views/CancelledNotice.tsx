import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** The plan is cancelled but runs until it expires; resubscribe. */
const CancelledNotice: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails, formatDate } = m;
  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <SoftIcon name="xmark" className="w-9 h-9 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-semibold text-red-900">{t('management.cancelled', 'Subscription Cancelled')}</h4>
          <p className="text-sm text-red-700 mt-1">
            {t('management.cancelledDesc', { date: formatDate(subscriptionDetails?.expirationDate || null), defaultValue: "Your subscription has been cancelled but you still have access until {{date}}. After this date, you'll be downgraded to the free plan." })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href="/subscribe"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary-dark transition-colors"
            >
              <SoftIcon name="sparkles" className="w-5 h-5" />
              {t('management.resubscribe', 'Resubscribe')}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancelledNotice;
