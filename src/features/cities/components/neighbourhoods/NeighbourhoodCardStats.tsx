import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbStats } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { demandLevel } from '../../utils/neighbourhoodTiers';

const DEMAND = {
  high: { label: 'High', text: 'text-green-600', bar: 'from-green-400 to-green-500' },
  medium: { label: 'Moderate', text: 'text-amber-600', bar: 'from-amber-400 to-amber-500' },
  low: { label: 'Low', text: 'text-red-500', bar: 'from-red-400 to-red-500' },
} as const;

/** Price, growth, yield, days on market and demand: the body of a neighbourhood card. */
const NeighbourhoodCardStats: React.FC<{ stats: SuburbStats }> = ({ stats }) => {
  const { t } = useTranslation();
  const k = 'exploreCities:ui.neighbourhoodCards.card';
  const vsAvg = stats.priceVsCityAvg;
  const growth = stats.priceGrowthYoY;
  const level = demandLevel(stats.demandScore);
  const demand = DEMAND[level];

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl p-3 border border-primary/10">
        <p className="text-[11px] font-medium text-neutral-500 mb-1">{t(`${k}.avgPrice`, 'Avg. price /m²')}</p>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xl font-extrabold text-neutral-900">
            €{stats.avgPricePerSqm.toLocaleString()}<span className="text-xs font-medium text-neutral-400">/m²</span>
          </span>
          <span className={`text-xs font-semibold ${vsAvg > 0 ? 'text-red-500' : vsAvg < 0 ? 'text-green-600' : 'text-neutral-500'}`}>
            {vsAvg > 0 ? '+' : ''}{vsAvg}% {t('exploreCities:ui.cityDashboard.vsCityAvg', 'vs city avg')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className={`text-center p-2.5 rounded-xl border ${growth > 0 ? 'bg-green-50 border-green-100' : growth < 0 ? 'bg-red-50 border-red-100' : 'bg-neutral-50 border-neutral-100'}`}>
          <span className={`text-base font-bold block ${growth > 0 ? 'text-green-600' : growth < 0 ? 'text-red-600' : 'text-neutral-600'}`}>
            {growth > 0 ? '+' : ''}{growth}%
          </span>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t(`${k}.yoyGrowth`, 'YoY growth')}</span>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-blue-50 border border-blue-100">
          <span className="text-base font-bold text-blue-600 block">{stats.rentalYield}%</span>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t(`${k}.rentalYield`, 'Rental yield')}</span>
        </div>
        <div className="text-center p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
          <span className="text-base font-bold text-neutral-700 block">{stats.daysOnMarket}</span>
          <span className="text-[10px] text-neutral-500 font-medium leading-tight block">{t(`${k}.daysOnMarket`, 'Days on market')}</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-neutral-600 flex items-center gap-1.5">
            <SoftIcon name="flame" className="w-4 h-4" />
            {t(`${k}.demand`, 'Demand')}
          </span>
          <span className={`text-xs font-bold ${demand.text}`}>{t(`${k}.demand_${level}`, demand.label)}</span>
        </div>
        <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full bg-gradient-to-r ${demand.bar}`} style={{ width: `${Math.min(100, Math.max(0, stats.demandScore))}%` }} />
        </div>
      </div>

      {stats.highlights.length > 0 && (
        <ul className="border-t border-neutral-100 pt-3 space-y-1.5">
          {stats.highlights.slice(0, 2).map(h => (
            <li key={h} className="text-xs text-neutral-600 flex items-start gap-2">
              <span className="text-primary mt-0.5 font-bold text-[10px]" aria-hidden="true">●</span>
              <span className="flex-1 leading-relaxed">{h}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default NeighbourhoodCardStats;
