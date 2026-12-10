/**
 * PriceHistorySection — the city dashboard's price history card.
 * Shimmers while loading, fades the chart in, and on failure offers a retry
 * instead of a dead end.
 */

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { CityPriceHistory } from '@/src/shared/types/cityInsights.types';
import PriceHistoryChart from './PriceHistoryChart';
import PriceHistorySkeleton from './PriceHistorySkeleton';

export interface PriceHistorySectionProps {
  city: string;
  data: CityPriceHistory | undefined;
  isLoading: boolean;
  isError: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}

const PriceHistorySection: React.FC<PriceHistorySectionProps> = ({ city, data, isLoading, isError, isRetrying, onRetry }) => {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const p = 'exploreCities:ui';

  let body: React.ReactNode;
  if (isLoading) {
    body = <PriceHistorySkeleton />;
  } else if (data && data.history.length > 0) {
    body = (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
      >
        <PriceHistoryChart
          history={data.history}
          dataSource={data.dataSource}
          fredUrl={data.fredUrl}
          city={city}
          recordedQuarters={data.recordedQuarters ?? 0}
        />
      </motion.div>
    );
  } else {
    body = (
      <div className="text-center py-10 text-neutral-400 text-sm">
        <SoftIcon name="chart" className="block w-12 h-12 mx-auto mb-2" />
        {isError ? (
          <div role="alert" className="flex flex-col items-center gap-2">
            <p>{t(`${p}.priceHistoryChart.loadError`, "We couldn't load the price history.")}</p>
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="min-h-[44px] px-4 text-sm font-semibold text-primary hover:underline disabled:opacity-60"
            >
              {isRetrying ? t(`${p}.priceHistoryChart.retrying`, 'Retrying…') : t(`${p}.priceHistoryChart.retry`, 'Try again')}
            </button>
          </div>
        ) : (
          <>
            {t(`${p}.cityDashboard.priceHistoryIsBeingPrepared`, 'Price history is being prepared for')} {city}.
          </>
        )}
      </div>
    );
  }

  return <div className="bg-white rounded-xl shadow-md border border-blue-100 p-5 sm:p-6 mb-6">{body}</div>;
};

export default PriceHistorySection;
