import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedNumber } from '@/src/components/ui/Animations';
import type { DirectoryStats } from '../../../domain/directoryFilters';

/** Totals in the hero (the same tinted cards as the Agents and Agencies pages): listings, businesses, professionals and categories. */
const DirectoryStatsBar: React.FC<{ total: number; stats: DirectoryStats }> = ({ total, stats }) => {
  const { t } = useTranslation('businessDirectory');
  const items = [
    { value: total, label: t('stats.totalListings'), tint: 'bg-blue-500/25 hover:bg-blue-500/35' },
    { value: stats.businesses, label: t('stats.businesses'), tint: 'bg-emerald-500/25 hover:bg-emerald-500/35' },
    { value: stats.individuals, label: t('stats.professionals'), tint: 'bg-violet-500/25 hover:bg-violet-500/35' },
    { value: stats.categories, label: t('stats.categories'), tint: 'bg-amber-500/25 hover:bg-amber-500/35' },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 max-w-4xl mx-auto mb-8 sm:mb-10">
      {items.map((stat) => (
        <div key={stat.label} className={`backdrop-blur-md rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 border border-white/20 text-center transition-all ${stat.tint}`}>
          <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1">
            <AnimatedNumber value={stat.value} duration={1200} />
          </div>
          <div className="text-[10px] sm:text-xs lg:text-sm text-white/60 font-medium uppercase tracking-wide">{stat.label}</div>
        </div>
      ))}
    </div>
  );
};

export default DirectoryStatsBar;
