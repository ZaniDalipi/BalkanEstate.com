import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { listingUsage } from '../../../../domain/listingUsage';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';
import UsageStatusMessage from './UsageStatusMessage';

/** Listings used this month (or this year on a yearly plan), with a bar and, near the limit, a way to ask for more. */
const ListingUsageCard: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { user, currentProduct, subscriptionDetails, isYearlyPlan, openRequestMore } = m;
  if (!subscriptionDetails) return null;
  const usage = listingUsage(user.subscription, currentProduct, subscriptionDetails.currentPlan.listingLimit, isYearlyPlan);
  const { limit, used, remaining, percentage, isOverLimit, barColor } = usage;
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SoftIcon name="home" className="w-9 h-9 flex-shrink-0" />
          <div>
            <p className="font-semibold text-neutral-800">
              {isYearlyPlan
                ? t('management.listingLimitYearly', 'Annual Listings')
                : t('management.listingLimit', 'Monthly Listings')}
            </p>
            <p className="text-sm text-neutral-500">
              {isYearlyPlan
                ? t('management.listingUsageYearly', { used, limit, defaultValue: '{{used}} of {{limit}} this year' })
                : t('management.listingUsage', { used, limit, defaultValue: '{{used}} of {{limit}} this month' })}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-2xl font-bold ${isOverLimit ? 'text-red-600' : 'text-neutral-800'}`}>
            {remaining}
          </p>
          <p className={`text-xs ${isOverLimit ? 'text-red-500' : 'text-neutral-500'}`}>
            {isOverLimit ? t('subscription:ui.subscriptionManagement.limitReached', 'limit reached') : t('management.remaining', 'remaining')}
          </p>
        </div>
      </div>

      {/* Progress Bar - Interactive & Color-Coded */}
      <div className="mt-3">
        <div className="w-full bg-neutral-100 rounded-full h-3 overflow-hidden">
          <div
            className={`${barColor} h-full rounded-full transition-all duration-500`}
            style={{ width: `${Math.min(100, percentage)}%` }}
            title={isYearlyPlan
              ? `${used} of ${limit} listings (this year)`
              : `${used} of ${limit} listings created this month`}
          />
        </div>

        <div className="mt-2 text-xs">
          <UsageStatusMessage usage={usage} isYearlyPlan={isYearlyPlan} />
        </div>

        {/* Request More Listings button - shown when usage ≥80% (monthly plans only) */}
        {usage.canRequestMore && (
          <div className="mt-4 pt-4 border-t border-neutral-200">
            <button
              onClick={openRequestMore}
              className="w-full px-4 py-2 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-100 font-medium text-sm transition-colors inline-flex items-center justify-center gap-2"
            >
              <SoftIcon name="envelope" className="w-5 h-5" />
              {t('subscription:ui.subscriptionManagement.requestMoreListings', 'Request More Listings')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ListingUsageCard;
