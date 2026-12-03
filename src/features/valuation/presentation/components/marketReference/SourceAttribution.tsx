import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MarketSource, OfficialBenchmark } from '../../../domain/marketReference';

interface SourceAttributionProps {
  source: MarketSource;
  official: OfficialBenchmark;
}

/** Where the figure comes from, and for which period. */
const SourceAttribution: React.FC<SourceAttributionProps> = ({ source, official }) => {
  const { t } = useTranslation(['valuation', 'common']);
  return (
    <div className="flex items-center justify-between gap-3 text-[11px] text-neutral-500">
      <span>
        {source === 'official' ? (
          <>
            {t('valuation:marketReference.sourceLabel', 'Source')}:{' '}
            <a href={official.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
              {official.sourceName} ↗
            </a>
          </>
        ) : (
          <>{t('valuation:marketReference.sourceListings', 'Aggregated from active BalkanEstate listings')}</>
        )}
      </span>
      <span className="whitespace-nowrap">{source === 'official' ? official.period : t('valuation:marketReference.live', 'Live')}</span>
    </div>
  );
};

export default SourceAttribution;
