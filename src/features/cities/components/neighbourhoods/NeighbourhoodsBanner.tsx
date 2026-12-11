import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { NeighbourhoodSummary, NeighbourhoodTierFilter } from '../../utils/neighbourhoodTiers';
import { TIER_FILTERS } from '../../utils/neighbourhoodTiers';
import { bannerPillClass, TIER_DEFAULTS } from './tierStyles';

interface Props {
  cityName: string;
  summary: NeighbourhoodSummary;
  cityAvgPricePerSqm: number;
  filter: NeighbourhoodTierFilter;
  counts: Record<NeighbourhoodTierFilter, number>;
  onFilterChange: (filter: NeighbourhoodTierFilter) => void;
}

/**
 * The dark banner over the neighbourhood cards: headline figures and the
 * price-band pills, the same way the Explore Cities banner sums up a country
 * and filters its cities.
 */
const NeighbourhoodsBanner: React.FC<Props> = ({ cityName, summary, cityAvgPricePerSqm, filter, counts, onFilterChange }) => {
  const { t } = useTranslation();
  const k = 'exploreCities:ui.neighbourhoodCards';
  const tiles: Array<{ icon: SoftIconName; value: string; label: string; accent?: string }> = [
    { icon: 'pin', value: String(summary.count), label: t(`${k}.stats.neighbourhoods`, 'Neighbourhoods') },
    { icon: 'cash', value: `€${cityAvgPricePerSqm.toLocaleString()}`, label: t(`${k}.stats.cityAvg`, 'City avg /m²') },
    {
      icon: 'chart',
      value: summary.priceRange ? `€${summary.priceRange.min.toLocaleString()}–${summary.priceRange.max.toLocaleString()}` : '—',
      label: t(`${k}.stats.priceRange`, 'Price range /m²'),
    },
    {
      icon: 'trendUp',
      value: summary.avgGrowth === null ? '—' : `${summary.avgGrowth > 0 ? '+' : ''}${summary.avgGrowth.toFixed(1)}%`,
      label: t(`${k}.stats.avgGrowth`, 'Avg growth'),
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-violet-900 to-purple-900 p-4 sm:p-6 mb-6">
      <p className="text-sm text-white/70 mb-4">
        {t(`${k}.subtitle`, { city: cityName, defaultValue: 'Every neighbourhood of {{city}}, grouped by price' })}
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-5">
        {tiles.map(tile => (
          <div key={tile.label} className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 text-center">
            <SoftIcon name={tile.icon} className="w-7 h-7 mx-auto mb-1.5" />
            <div className={`text-base sm:text-xl font-black mb-0.5 whitespace-nowrap ${tile.accent ?? 'text-white'}`}>{tile.value}</div>
            <div className="text-[10px] sm:text-xs text-white/60 font-medium uppercase tracking-wide">{tile.label}</div>
          </div>
        ))}
      </div>
      <div role="group" aria-label={t(`${k}.filterLabel`, 'Filter neighbourhoods by price')} className="flex flex-wrap gap-2">
        {TIER_FILTERS.map(option => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => onFilterChange(option)}
            className={bannerPillClass(filter === option)}
          >
            {t(`${k}.filters.${option}`, TIER_DEFAULTS[option])} ({counts[option]})
          </button>
        ))}
      </div>
    </div>
  );
};

export default NeighbourhoodsBanner;
