/**
 * PriceHistoryChart — 8-year quarterly price history of a city.
 * Quarters recorded by BalkanEstate are marked; older quarters are estimated.
 * Lightweight SVG, no chart library.
 */

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { QuarterlyPricePoint } from '@/src/shared/types/cityInsights.types';
import { chartGeometry, historyGrowth } from '../../../domain/priceHistoryChart';
import PriceHistoryHeader from './PriceHistoryHeader';
import PriceHistoryPlot from './PriceHistoryPlot';
import PriceHistoryFooter from './PriceHistoryFooter';

export interface PriceHistoryChartProps {
  history: QuarterlyPricePoint[];
  dataSource: 'bis' | 'estimated';
  fredUrl: string | null;
  city: string;
  /** Quarters recorded by BalkanEstate; marked with dots on the line. */
  recordedQuarters?: number;
}

const PriceHistoryChart: React.FC<PriceHistoryChartProps> = ({ history, dataSource, fredUrl, city, recordedQuarters = 0 }) => {
  const { t } = useTranslation();
  const geometry = useMemo(() => chartGeometry(history), [history]);
  const growth = useMemo(() => historyGrowth(history), [history]);
  const latest = history[history.length - 1];

  if (!geometry || !latest) {
    return (
      <div className="h-72 flex items-center justify-center bg-neutral-50 rounded-xl">
        <p className="text-neutral-400 text-sm">
          {t('exploreCities:ui.priceHistoryChart.noPriceHistoryAvailable', 'No price history available')}
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <PriceHistoryHeader
        city={city}
        dataSource={dataSource}
        yoy={growth.yoy}
        fiveYear={growth.fiveYear}
        latestPrice={latest.pricePerSqm}
      />
      <PriceHistoryPlot geometry={geometry} city={city} />
      <PriceHistoryFooter observations={history.length} recordedQuarters={recordedQuarters} fredUrl={fredUrl} />
    </div>
  );
};

export default PriceHistoryChart;
