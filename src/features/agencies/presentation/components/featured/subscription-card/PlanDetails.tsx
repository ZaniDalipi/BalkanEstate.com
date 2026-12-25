import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { FeaturedSubscription } from '../../../../data/agencyApi';
import { formatPlanDate } from '../../../../domain/featuredPlan';

/** The trial note, interval, price and discount, dates, coupon and cancel notice. */
export const PlanDetails: React.FC<{ subscription: FeaturedSubscription; isActive: boolean }> = ({ subscription, isActive }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <>
      {subscription.isTrial && (
        <div className="bg-blue-100 border border-blue-200 rounded-lg p-3">
          <p className="text-sm font-semibold text-blue-800">
            {t('agencies:featured.subscription.freeTrialActive', 'Free Trial Active')}
          </p>
          <p className="text-xs text-blue-600 mt-1">
            {t('agencies:featured.subscription.trialEndsOn', 'Your free trial ends on {{date}}', { date: formatPlanDate(subscription.currentPeriodEnd) })}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.interval', 'Interval')}</p>
          <p className="font-semibold text-neutral-800 capitalize">
            {subscription.interval}
          </p>
        </div>
        <div>
          <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.price', 'Price')}</p>
          <p className="font-semibold text-neutral-800">
            €{subscription.price}
            {subscription.discountApplied > 0 && (
              <span className="text-xs text-green-600 ml-2">
                (-€{subscription.discountApplied})
              </span>
            )}
          </p>
        </div>
        <div>
          <p className="text-sm text-neutral-500">{t('agencies:featured.subscription.startDate', 'Start Date')}</p>
          <p className="font-semibold text-neutral-800">
            {formatPlanDate(subscription.startDate)}
          </p>
        </div>
        <div>
          <p className="text-sm text-neutral-500">
            {isActive ? t('agencies:featured.subscription.renewsOn', 'Renews On') : t('agencies:featured.subscription.endedOn', 'Ended On')}
          </p>
          <p className="font-semibold text-neutral-800">
            {formatPlanDate(subscription.currentPeriodEnd)}
          </p>
        </div>
      </div>

      {subscription.appliedCouponCode && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <p className="text-sm text-green-800">
            {t('agencies:featured.subscription.couponApplied', '✓ Coupon {{code}} applied', { code: subscription.appliedCouponCode })}
          </p>
        </div>
      )}

      {subscription.cancelAtPeriodEnd && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-sm text-yellow-800">
            <SoftIcon name="warning" className="inline-block w-5 h-5 mr-1 align-[-4px]" />
            {t('agencies:featured.subscription.cancelAtPeriodEnd', 'Subscription will be canceled at the end of the current period')}
          </p>
        </div>
      )}
    </>
  );
};
