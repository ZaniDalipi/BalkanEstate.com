import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import DataFreshness from '../DataFreshness';

/** Which figures are sourced and which are estimates, and how fresh the set is. */
const MarketIntelligenceCard: React.FC<{ lastFetchedAt: Date | null }> = ({ lastFetchedAt }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="mb-8 p-5 bg-blue-50 rounded-2xl border border-violet-200 shadow-sm backdrop-blur-sm">
      <div className="flex items-start gap-4">
        <SoftIcon name="chart" className="w-12 h-12 flex-shrink-0" />
        <div>
          <h4 className="font-bold text-slate-900 mb-1 text-lg">{t('aiInsights.title')}</h4>
          <p className="text-sm text-slate-600 mb-2">
            {t('aiInsights.estimatesNotice', 'Price per m² comes from official and research sources where available — each city page names its source. Growth, demand, rental-yield and investment figures are AI-generated estimates, not official statistics: use them as a rough guide and check current listings and official data before deciding.')}
          </p>
          {/* Freshest row in the set: the age a reader should judge these
              figures by. Sourced from the data, not from "now". */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <DataFreshness fetchedAt={lastFetchedAt} />
            <span className="text-xs text-slate-500">{t('aiInsights.dataSource')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketIntelligenceCard;
