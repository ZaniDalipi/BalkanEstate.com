import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SubscriptionManagementModel } from '../hooks/useSubscriptionManagement';

/** The plan came from a coupon: free until it expires. */
const CouponInfoCard: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { subscriptionDetails, formatDate } = m;
  return (
    <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <SoftIcon name="ticket" className="w-9 h-9 flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-yellow-900">{t('management.couponTitle', 'Coupon Subscription')}</h4>
          <p className="text-sm text-yellow-700 mt-1">
            {t('management.couponDescription', "You're enjoying this plan for free through a coupon code. When your free period ends, you can continue by subscribing to a paid plan.")}
          </p>
          <p className="text-xs text-yellow-600 mt-2">
            {t('management.couponValue', 'Coupon value: FREE')} • {t('management.couponExpires', { date: formatDate(subscriptionDetails.expirationDate), defaultValue: 'Expires: {{date}}' })}
          </p>
        </div>
      </div>
    </div>
  );
};

export default CouponInfoCard;
