import React from 'react';
import { useTranslation } from 'react-i18next';

export interface PriceHistoryFooterProps {
  observations: number;
  recordedQuarters: number;
  fredUrl: string | null;
}

/** Counts and source line under the price history chart. */
const PriceHistoryFooter: React.FC<PriceHistoryFooterProps> = ({ observations, recordedQuarters, fredUrl }) => {
  const { t } = useTranslation();
  const p = 'exploreCities:ui.priceHistoryChart';

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-neutral-400">
      <span className="flex items-center gap-3">
        <span>{observations} {t(`${p}.quarterlyObservations`, 'quarterly observations')}</span>
        {recordedQuarters > 0 && (
          <span className="flex items-center gap-1 text-blue-600">
            <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full bg-blue-500" />
            {t(`${p}.quartersRecorded`, 'Quarters recorded: {{count}}', { count: recordedQuarters })}
          </span>
        )}
      </span>
      <span>
        {t(`${p}.source`, 'Source:')}{' '}
        {fredUrl ? (
          <a href={fredUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
            {t(`${p}.fredBisResidentialPropertyPrice`, 'FRED · BIS Residential Property Price Index ↗')}
          </a>
        ) : (
          t(`${p}.estimatedFromRegionalComparableCities`, 'estimated from regional comparable cities')
        )}
      </span>
    </div>
  );
};

export default PriceHistoryFooter;
