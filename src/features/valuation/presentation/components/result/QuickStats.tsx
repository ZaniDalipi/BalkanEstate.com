import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { formatPrice } from '@/src/shared/utils/currency';
import type { MarketTrend, PropertyValuation } from '../../../domain/valuation';

const TREND_ICON: Record<MarketTrend, SoftIconName> = { rising: 'trendUp', declining: 'trendDown', stable: 'scales' };

interface QuickStatsProps {
  valuation: PropertyValuation;
}

/** €/m², market trend, demand and days on market. */
const QuickStats: React.FC<QuickStatsProps> = ({ valuation }) => {
  const { t } = useTranslation(['valuation']);
  const formatValue = (value: number) => formatPrice(value, valuation.country);
  // Anything the API sends besides rising/declining reads as stable.
  const trend: MarketTrend = valuation.marketTrend === 'rising' || valuation.marketTrend === 'declining' ? valuation.marketTrend : 'stable';
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-white rounded-xl p-4 border border-neutral-200 text-center">
        <p className="text-xs font-medium text-neutral-500 mb-1">
          {t('valuation:result.pricePerSqm')}
        </p>
        <p className="text-lg font-bold text-neutral-800">
          {formatValue(valuation.pricePerSqm)}/m²
        </p>
      </div>

      <div className="bg-white rounded-xl p-4 border border-neutral-200 text-center">
        <p className="text-xs font-medium text-neutral-500 mb-1">
          {t('valuation:result.marketTrend')}
        </p>
        <div className="flex items-center justify-center gap-1.5">
          <SoftIcon name={TREND_ICON[trend]} className="w-6 h-6" />
          <span className="text-lg font-bold text-neutral-800">
            {t(`valuation:marketTrend.${trend}`)}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border border-neutral-200 text-center">
        <p className="text-xs font-medium text-neutral-500 mb-1">
          {t('valuation:result.demandScore')}
        </p>
        <p className="text-lg font-bold text-neutral-800">
          {valuation.demandScore}/100
        </p>
      </div>

      <div className="bg-white rounded-xl p-4 border border-neutral-200 text-center">
        <p className="text-xs font-medium text-neutral-500 mb-1">
          {t('valuation:result.avgDaysOnMarket')}
        </p>
        <p className="text-lg font-bold text-neutral-800">
          {valuation.avgDaysOnMarket || '—'} {valuation.avgDaysOnMarket ? t('valuation:result.days') : ''}
        </p>
      </div>
    </div>
  );
};

export default QuickStats;
