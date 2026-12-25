import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { FeaturedSubscription } from '../../../../data/agencyApi';
import { featuredStatusColor, featuredStatusIcon } from '../../../../domain/featuredPlan';

/** The plan's title and status badge, and Boost Your Visibility. */
export const PlanStatusHeader: React.FC<{ subscription: FeaturedSubscription; onUpgrade?: () => void }> = ({ subscription, onUpgrade }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3">
        <div>
          <h3 className="text-lg font-bold text-neutral-800">{t('agencies:featured.subscription.featuredAgency', 'Featured Agency')}</h3>
          <div
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-semibold ${featuredStatusColor(subscription.status)}`}
          >
            <SoftIcon name={featuredStatusIcon(subscription.status)} className="w-5 h-5 flex-shrink-0" />
            <span className="capitalize">{subscription.status}</span>
          </div>
        </div>
      </div>
      {/* Boost Your Visibility link */}
      {onUpgrade && (
        <button
          onClick={onUpgrade}
          className="text-sm text-primary hover:text-primary-dark font-medium hover:underline transition-colors"
        >
          {t('agencies:featured.subscription.boostVisibility', 'Boost Your Visibility')}
        </button>
      )}
    </div>
  );
};
