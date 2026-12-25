import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FeaturedAgencyStatus } from '../../../../data/agencyApi';
import { daysLeftColor, formatPlanDate } from '../../../../domain/featuredPlan';

/** Featured without a plan (an older or direct change): the time left and the end date. */
export const FeaturedWithoutPlan: React.FC<{ agencyStatus: FeaturedAgencyStatus }> = ({ agencyStatus }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="bg-blue-50 rounded-xl shadow-md p-6 border-2 border-purple-200">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-neutral-800 mb-2">
            {t('agencies:featured.subscription.currentlyFeatured', 'Agency Currently Featured')}
          </h3>
          <p className="text-sm text-neutral-600 mb-3">
            {t('agencies:featured.subscription.receivingVisibility', 'Your agency is currently featured and receiving enhanced visibility.')}
          </p>
          <div className="bg-white border border-purple-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-neutral-700">{t('agencies:featured.subscription.timeRemaining', 'Time Remaining')}</span>
              <span className={`text-lg font-bold ${daysLeftColor(agencyStatus.daysRemaining)}`}>
                {agencyStatus.daysRemaining} {agencyStatus.daysRemaining === 1 ? t('common:day', 'day') : t('common:days', 'days')}
              </span>
            </div>
            {agencyStatus.featuredEndDate && (
              <p className="text-xs text-neutral-500">
                {t('agencies:featured.subscription.expires', 'Expires:')} {formatPlanDate(agencyStatus.featuredEndDate)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
