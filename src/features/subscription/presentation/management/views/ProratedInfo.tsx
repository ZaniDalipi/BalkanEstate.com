import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** How the value left on the plan is credited when upgrading. */
const ProratedInfo: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails } = m;
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <SoftIcon name="info" className="w-9 h-9 flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-blue-900">{t('management.proRatedPricing', 'Pro-rated Upgrade Pricing')}</h4>
          <p className="text-sm text-blue-700 mt-1">
            {t('management.proRatedDesc', { remaining: subscriptionDetails.remainingValue.toFixed(2), defaultValue: 'When you upgrade, we calculate the unused value from your current plan (€{{remaining}} remaining) and apply it as a discount to your new plan.' })}
          </p>
          <p className="text-xs text-blue-600 mt-2">
            {t('management.dailyRateInfo', { rate: subscriptionDetails.dailyRate.toFixed(2), used: subscriptionDetails.daysUsed, total: subscriptionDetails.totalDays, credit: subscriptionDetails.remainingValue.toFixed(2), defaultValue: 'Daily rate: €{{rate}}/day • Days used: {{used}} of {{total}} • Credit available: €{{credit}}' })}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProratedInfo;
