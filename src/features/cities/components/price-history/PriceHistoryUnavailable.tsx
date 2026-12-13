import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

export type PriceHistoryUnavailableReason = 'failed' | 'not-found' | 'empty';

export interface PriceHistoryUnavailableProps {
  city: string;
  reason: PriceHistoryUnavailableReason;
  isRetrying: boolean;
  onRetry: () => void;
}

const ACTION = 'min-h-[44px] px-4 text-sm font-semibold text-primary hover:underline disabled:opacity-60';

/**
 * What the price history card shows when there is no chart: a retry when the
 * request failed, a way to other cities when this one has no history.
 */
const PriceHistoryUnavailable: React.FC<PriceHistoryUnavailableProps> = ({ city, reason, isRetrying, onRetry }) => {
  const { t } = useTranslation();
  const p = 'exploreCities:ui';

  return (
    <div className="text-center py-10 text-neutral-400 text-sm">
      <SoftIcon name="chart" className="block w-12 h-12 mx-auto mb-2" />
      {reason === 'failed' && (
        <div role="alert" className="flex flex-col items-center gap-2">
          <p>{t(`${p}.priceHistoryChart.loadError`, "We couldn't load the price history.")}</p>
          <button type="button" onClick={onRetry} disabled={isRetrying} className={ACTION}>
            {isRetrying ? t(`${p}.priceHistoryChart.retrying`, 'Retrying…') : t(`${p}.priceHistoryChart.retry`, 'Try again')}
          </button>
        </div>
      )}
      {reason === 'not-found' && (
        <div className="flex flex-col items-center gap-2">
          <p>{t(`${p}.priceHistoryChart.notTracked`, "We don't have price history for {{city}} yet.", { city })}</p>
          <button type="button" onClick={() => navigate(paths.exploreCities())} className={ACTION}>
            {t(`${p}.priceHistoryChart.browseCities`, 'Browse other cities')}
          </button>
        </div>
      )}
      {reason === 'empty' && (
        <p>
          {t(`${p}.cityDashboard.priceHistoryIsBeingPrepared`, 'Price history is being prepared for')} {city}.
        </p>
      )}
    </div>
  );
};

export default PriceHistoryUnavailable;
