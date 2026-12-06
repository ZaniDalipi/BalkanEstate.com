/**
 * PropertyPriceHistory — the price history section of a listing page:
 *   1. Stats row: current price, starting price, total change, price/m²
 *   2. Price trend area chart (SVG, no external library)
 *   3. Per-change bar chart
 *   4. Change timeline
 *   5. A rental's pricing schedule
 * It always renders from the listing's own fields; the recorded history enriches it.
 */
import React, { useMemo } from 'react';
import type { Property } from '@/src/shared/types';
import { useTranslation } from 'react-i18next';
import { usePriceHistory } from '../hooks/usePriceHistory';
import { buildPriceHistory, pricePerSquareMetreSeries } from '../../domain/priceHistory';
import SectionHeader from './price-history/SectionHeader';
import PriceHistoryStats from './price-history/PriceHistoryStats';
import PriceTrendChart from './price-history/PriceTrendChart';
import ChangeBarChart from './price-history/ChangeBarChart';
import ChangeTimeline from './price-history/ChangeTimeline';
import PriceIntervalsSection from './price-history/PriceIntervalsSection';

const CHART_TITLE = 'text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3';

const PropertyPriceHistory: React.FC<{ property: Property }> = ({ property }) => {
  const { t } = useTranslation(['property']);
  const { data, isLoading } = usePriceHistory(property.id);
  // Memoised so the charts' own memos are not busted by new arrays on every render.
  const view = useMemo(() => buildPriceHistory(property, data), [property, data]);
  const { entries, sqft } = view;
  const perSqm = useMemo(() => pricePerSquareMetreSeries(entries, sqft), [entries, sqft]);

  return (
    <div className="bg-white rounded-2xl border border-neutral-100 shadow-sm p-4 sm:p-6">
      <SectionHeader count={view.recordedCount} t={t} />
      <PriceHistoryStats view={view} />

      {/* Shimmer over the chart area while the recorded history loads */}
      {isLoading && <div className="h-60 bg-neutral-50 rounded-xl animate-pulse mb-6" />}

      {!isLoading && (
        <>
          {entries.length >= 2 && (
            <div className="mb-8">
              <h4 className={CHART_TITLE}>{t('property:priceHistorySection.priceTrend', 'Price Trend')}</h4>
              <PriceTrendChart entries={entries} />
            </div>
          )}

          {view.changeCount >= 2 && (
            <div className="mb-8">
              <h4 className={CHART_TITLE}>{t('property:priceHistorySection.changeMagnitude', 'Change Magnitude')}</h4>
              <ChangeBarChart entries={entries} />
            </div>
          )}

          {perSqm && (
            <div className="mb-8">
              <h4 className={CHART_TITLE}>{t('property:priceHistorySection.pricePerSqmTrend', 'Price per m² Trend')}</h4>
              <PriceTrendChart entries={perSqm} />
              <p className="text-[10px] text-neutral-400 text-right mt-1">{t('property:priceHistorySection.valuesInEurPerSqm', 'Values in €/m²')}</p>
            </div>
          )}
        </>
      )}

      <ChangeTimeline entries={entries} sqft={sqft} />
      {view.isRental && view.intervals.length > 0 && <PriceIntervalsSection intervals={view.intervals} currentPrice={view.currentPrice} />}
    </div>
  );
};

export default PropertyPriceHistory;
