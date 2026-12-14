import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ListingUsage } from '../../../../domain/listingUsage';

/** One line under the usage bar: limit reached, almost there, 80% used, or plenty of space. */
const UsageStatusMessage: React.FC<{ usage: ListingUsage; isYearlyPlan: boolean }> = ({ usage, isYearlyPlan }) => {
  const { t } = useTranslation('subscription');
  const { percentage, isOverLimit } = usage;
  if (isOverLimit) {
    return <span className="text-red-600 font-semibold"><SoftIcon name="warning" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{isYearlyPlan ? t('subscription:ui.subscriptionManagement.annual', 'Annual') : t('subscription:ui.subscriptionManagement.monthly', 'Monthly')} {t('subscription:ui.subscriptionManagement.limitReached2', 'limit reached.')} {!isYearlyPlan && t('subscription:ui.subscriptionManagement.waitForNextMonthOr', 'Wait for next month or ')}{t('subscription:ui.subscriptionManagement.upgradeYourPlan', 'Upgrade your plan.')}</span>;
  }
  if (percentage >= 90) {
    return <span className="text-amber-600"><SoftIcon name="bolt" className="inline-block w-4 h-4 mr-1 align-[-3px]" />{t('subscription:ui.subscriptionManagement.almostThere', 'Almost there! (')}{Math.round(percentage)}{t('subscription:ui.subscriptionManagement.used', '% used)')}</span>;
  }
  if (percentage >= 80) {
    return <span className="text-amber-500">{Math.round(percentage)}{t('subscription:ui.subscriptionManagement.of', '% of')} {isYearlyPlan ? 'annual' : 'monthly'} {t('subscription:ui.subscriptionManagement.limitUsed', 'limit used')}</span>;
  }
  return <span className="text-green-600">{t('subscription:ui.subscriptionManagement.youHavePlentyOfSpace', '✓ You have plenty of space')} {isYearlyPlan ? t('subscription:ui.subscriptionManagement.thisYear', 'this year') : t('subscription:ui.subscriptionManagement.thisMonth', 'this month')}</span>;
};

export default UsageStatusMessage;
