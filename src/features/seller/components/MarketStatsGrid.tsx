import { formatDMY } from '@/src/shared/utils/dmyDate';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';

const isFigure = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** The city's three headline figures, each shown only when the data has it. */
const MarketStatsGrid: React.FC<{ market: CityMarketData }> = ({ market }) => {
  const { t } = useTranslation('seller');
  const stats = [
    isFigure(market.avgPricePerSqm) && market.avgPricePerSqm > 0 && {
      key: 'price', value: `€${Math.round(market.avgPricePerSqm).toLocaleString('en-US')}`, className: 'text-primary',
      label: t('seller:ui.marketInsightsAnimation.avgPriceM', 'Avg. Price/m²'),
    },
    isFigure(market.averageDaysOnMarket) && market.averageDaysOnMarket > 0 && {
      key: 'days', value: String(Math.round(market.averageDaysOnMarket)), className: 'text-green-600',
      label: t('seller:ui.marketInsightsAnimation.daysToSell', 'Days to Sell'),
    },
    isFigure(market.priceGrowthYoY) && {
      key: 'yoy', value: `${market.priceGrowthYoY > 0 ? '+' : ''}${market.priceGrowthYoY}%`,
      className: market.priceGrowthYoY >= 0 ? 'text-green-600' : 'text-red-600',
      label: t('seller:ui.marketInsightsAnimation.yoyGrowth', 'YoY Growth'),
    },
  ].filter((s): s is { key: string; value: string; className: string; label: string } => Boolean(s));

  if (stats.length === 0) return null;
  return (
    <>
      <div className="grid grid-cols-3 gap-4 mt-8 w-full max-w-2xl">
        {stats.map((s) => (
          <div key={s.key} className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 text-center">
            <div className={`text-2xl font-bold ${s.className}`}>{s.value}</div>
            <div className="text-xs text-gray-600 mt-1">{s.label}</div>
          </div>
        ))}
      </div>
      {market.lastUpdated && (
        <p className="mt-4 text-xs text-neutral-500 text-center">
          <SoftIcon name="chart" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
          {t('seller:ui.marketInsightsAnimation.liveMarketDataPoweredBy', 'Live market data powered by AI • Updated')}{' '}
          {formatDMY(market.lastUpdated)}
        </p>
      )}
    </>
  );
};

export default MarketStatsGrid;
