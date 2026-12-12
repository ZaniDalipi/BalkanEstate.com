/**
 * PriceHistorySection — the city dashboard's price history card.
 * Shimmers while loading, fades the chart in, and otherwise says why there is
 * no chart with a next step (retry, or other cities) — never a dead end.
 */

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { CityPriceHistory } from '@/src/shared/types/cityInsights.types';
import PriceHistoryChart from './PriceHistoryChart';
import PriceHistorySkeleton from './PriceHistorySkeleton';
import PriceHistoryUnavailable, { PriceHistoryUnavailableReason } from './PriceHistoryUnavailable';

export interface PriceHistorySectionProps {
  city: string;
  data: CityPriceHistory | undefined;
  isLoading: boolean;
  isError: boolean;
  /** The server has no price history for this city (404): nothing to retry. */
  isNotFound: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}

const PriceHistorySection: React.FC<PriceHistorySectionProps> = ({ city, data, isLoading, isError, isNotFound, isRetrying, onRetry }) => {
  const reduceMotion = useReducedMotion();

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
    const reason: PriceHistoryUnavailableReason = isNotFound ? 'not-found' : isError ? 'failed' : 'empty';
    body = <PriceHistoryUnavailable city={city} reason={reason} isRetrying={isRetrying} onRetry={onRetry} />;
  }

  return <div className="bg-white rounded-xl shadow-md border border-blue-100 p-5 sm:p-6 mb-6">{body}</div>;
};

export default PriceHistorySection;
