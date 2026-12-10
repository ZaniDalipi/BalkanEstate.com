import React from 'react';
import { useTranslation } from 'react-i18next';
import type { QuarterlyPricePoint } from '@/src/shared/types/cityInsights.types';

export interface PriceHistoryTooltipProps {
  point: QuarterlyPricePoint;
  /** Horizontal position as a percentage of the chart width. */
  leftPercent: number;
}

/** Hover card for one quarter: price, and whether it was recorded or estimated. */
const PriceHistoryTooltip: React.FC<PriceHistoryTooltipProps> = ({ point, leftPercent }) => {
  const { t } = useTranslation();
  const p = 'exploreCities:ui.priceHistoryChart';

  return (
    <div
      role="tooltip"
      className="absolute pointer-events-none bg-neutral-900 text-white text-xs rounded-lg shadow-lg px-3 py-2"
      style={{ left: `${leftPercent}%`, top: 8, transform: 'translateX(-50%)' }}
    >
      <p className="font-bold">
        {point.period}
        {point.recorded && point.complete === false && (
          <span className="font-normal text-neutral-300"> · {t(`${p}.inProgress`, 'in progress')}</span>
        )}
      </p>
      <p>€{point.pricePerSqm.toLocaleString()}/m²</p>
      {point.recorded ? (
        <p className="text-[10px] text-blue-200 mt-0.5">
          {t(`${p}.recordedQuarter`, 'Recorded by BalkanEstate')}
          {point.sampleCount != null && (
            <> · {t(`${p}.readings`, 'Readings: {{count}}', { count: point.sampleCount })}</>
          )}
        </p>
      ) : (
        <>
          <p className="text-[10px] text-neutral-300 mt-0.5">{t(`${p}.estimatedQuarter`, 'Estimated')}</p>
          {point.transactionVolume != null && (
            <p className="text-[10px] text-neutral-300">
              {t(`${p}.approxTransactions`, 'Transactions: ~{{count}}', { count: point.transactionVolume })}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default PriceHistoryTooltip;
