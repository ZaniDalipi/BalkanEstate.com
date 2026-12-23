import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbStats } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { buildApartmentPriceEstimates, formatTypicalSize } from '../../../domain/priceEstimates';
import { versusAverage } from '../../../domain/suburbProfile';

/** The price per m² against the city average, with the typical price. */
export const SuburbPriceCard: React.FC<{ stats: SuburbStats; cityAvgPricePerSqm: number }> = ({ stats, cityAvgPricePerSqm }) => {
  const { t } = useTranslation();
  const vs = versusAverage(stats.priceVsCityAvg);
  return (
    <div className={`rounded-xl p-4 border ${vs.cardTint}`}>
      <div className="flex items-baseline justify-between gap-2 mb-0.5">
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-neutral-900">€{stats.avgPricePerSqm.toLocaleString()}</span>
          <span className="text-sm text-neutral-400">/m²</span>
        </div>
        <span className={`text-sm font-bold ${vs.color} text-right`}>{vs.label}</span>
      </div>
      <p className="text-[10px] text-neutral-400 mb-2">{t('exploreCities:ui.suburbDetailPanel.averageAskingPricePerM', 'Average asking price per m²')}</p>
      {stats.medianPrice > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-current/10">
          <span className="text-xs text-neutral-500">{t('exploreCities:ui.suburbDetailPanel.typicalPropertyPrice', 'Typical property price')}</span>
          <span className="text-sm font-bold text-neutral-900">€{stats.medianPrice.toLocaleString()}</span>
        </div>
      )}
      <div className="flex items-center justify-between pt-1.5">
        <span className="text-xs text-neutral-500">{t('exploreCities:ui.suburbDetailPanel.cityAverage', 'City average')}</span>
        <span className="text-xs text-neutral-600">€{cityAvgPricePerSqm.toLocaleString()}/m²</span>
      </div>
    </div>
  );
};

const Metric: React.FC<{ icon?: React.ComponentProps<typeof SoftIcon>['name']; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="p-3 bg-neutral-50 rounded-lg">
    <div className="flex items-center gap-1.5 mb-1">
      {icon && <SoftIcon name={icon} className="w-5 h-5 flex-shrink-0" />}
      <span className="text-[10px] text-neutral-500 font-medium">{label}</span>
    </div>
    {children}
  </div>
);

/** Growth, yield, days on market and active listings. */
export const SuburbKeyMetrics: React.FC<{ stats: SuburbStats }> = ({ stats }) => {
  const { t } = useTranslation();
  const growthPos = stats.priceGrowthYoY >= 0;
  return (
    <div className="grid grid-cols-2 gap-2">
      <Metric icon={growthPos ? 'trendUp' : 'trendDown'} label={t('exploreCities:ui.suburbDetailPanel.yoyGrowth', 'YoY Growth')}>
        <div className={`text-xl font-bold ${growthPos ? 'text-green-600' : 'text-red-500'}`}>{growthPos ? '+' : ''}{stats.priceGrowthYoY}%</div>
      </Metric>
      <Metric label={t('exploreCities:ui.suburbDetailPanel.rentalYield', 'Rental Yield')}>
        <div className="text-xl font-bold text-blue-600">{stats.rentalYield}%</div>
      </Metric>
      <Metric icon="calendar" label={t('exploreCities:ui.suburbDetailPanel.daysOnMarket', 'Days on Market')}>
        <div className="text-xl font-bold text-neutral-900">
          {stats.daysOnMarket}<span className="text-xs text-neutral-400 ml-0.5 font-normal">d</span>
        </div>
      </Metric>
      <Metric icon="home" label={t('exploreCities:ui.suburbDetailPanel.activeListings', 'Active Listings')}>
        <div className="text-xl font-bold text-neutral-900">{stats.listingsCount.toLocaleString()}</div>
      </Metric>
    </div>
  );
};

/**
 * Typical apartment prices. Nothing when the €/m² is missing or implausible —
 * better no estimates than a grid of confident "€0" tiles.
 */
export const SuburbPriceEstimates: React.FC<{ avgPricePerSqm: number }> = ({ avgPricePerSqm }) => {
  const { t } = useTranslation();
  const estimates = buildApartmentPriceEstimates(avgPricePerSqm);
  if (estimates.length === 0) return null;
  return (
    <div>
      <p className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-2">{t('exploreCities:ui.suburbDetailPanel.estimatedPrices', 'Estimated Prices')}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {estimates.map(({ type, size, price }) => (
          <div key={type} className="p-2.5 bg-neutral-50 rounded-lg border border-neutral-100 min-w-0">
            <div className="text-[10px] font-semibold text-neutral-500 truncate" title={type}>{type}</div>
            <div className="text-sm font-bold text-primary tabular-nums whitespace-nowrap leading-tight mt-0.5">€{price.toLocaleString()}</div>
            <div className="text-[9px] text-neutral-400 tabular-nums mt-0.5">{formatTypicalSize(size)}</div>
          </div>
        ))}
      </div>
      <p className="text-[9px] text-neutral-400 mt-1.5 text-right">
        {t('exploreCities:ui.suburbDetailPanel.basedOnAvg', 'Based on avg €')}{avgPricePerSqm.toLocaleString()}/m² × typical sizes
      </p>
    </div>
  );
};
