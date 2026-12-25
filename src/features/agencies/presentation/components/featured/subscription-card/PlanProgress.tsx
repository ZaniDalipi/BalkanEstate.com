import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { FeaturedSubscription } from '../../../../data/agencyApi';
import { daysLeftColor, formatPlanDate, progressBarColor } from '../../../../domain/featuredPlan';

/** How much of the period is left: days, a bar with its share, and the period's dates. */
export const PlanProgress: React.FC<{ subscription: FeaturedSubscription; daysRemaining: number; progressPercentage: number }> = ({ subscription, daysRemaining, progressPercentage }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-neutral-700">
          <SoftIcon name={subscription.isTrial ? 'party' : 'calendar'} className="inline-block w-5 h-5 mr-1 align-[-4px]" />
          {subscription.isTrial ? t('agencies:featured.subscription.freeTrialProgress', 'Free Trial Progress') : t('agencies:featured.subscription.subscriptionPeriod', 'Subscription Period')}
        </span>
        <span className={`font-bold ${daysLeftColor(daysRemaining)}`}>
          {t('agencies:featured.subscription.daysLeft', '{{count}} days left', { count: daysRemaining })}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
        <div
          className={`h-full ${progressBarColor(daysRemaining)} transition-all duration-500 ease-out relative`}
          style={{ width: `${progressPercentage}%` }}
        >
          {/* Animated shine effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
        </div>

        {/* Days remaining label inside progress bar */}
        {progressPercentage > 20 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold text-white drop-shadow-md">
              {Math.round(progressPercentage)}%
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>{formatPlanDate(subscription.startDate)}</span>
        <span>{formatPlanDate(subscription.currentPeriodEnd)}</span>
      </div>
    </div>
  );
};
