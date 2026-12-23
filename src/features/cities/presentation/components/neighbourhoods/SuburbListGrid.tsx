import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';

interface Props {
  suburbs: SuburbEntry[];
  selected: SuburbEntry | null;
  onPick: (suburb: SuburbEntry) => void;
}

/** Every neighbourhood as a card: rank, price per m², against the city average, growth and demand. */
const SuburbListGrid: React.FC<Props> = ({ suburbs, selected, onPick }) => {
  const { t } = useTranslation(['exploreCities']);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {suburbs.map((suburb) => {
        const vsAvg = suburb.stats.priceVsCityAvg;
        const isSelected = selected?.name === suburb.name;
        return (
          <button
            key={suburb.name}
            onClick={() => onPick(suburb)}
            className={`text-left p-4 rounded-xl border transition-all ${
              isSelected
                ? 'border-primary/40 bg-primary/5 shadow-sm'
                : 'border-neutral-100 bg-neutral-50 hover:border-primary/20 hover:bg-primary/5'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-neutral-900 truncate">{suburb.name}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-neutral-200 text-neutral-600 flex-shrink-0">
                #{suburb.rank}
              </span>
            </div>
            <div className="text-base font-bold text-neutral-900 mb-1">
              €{suburb.stats.avgPricePerSqm.toLocaleString()}/m²
            </div>
            <div className={`text-[11px] font-semibold mb-2 ${vsAvg > 0 ? 'text-red-500' : vsAvg < 0 ? 'text-green-600' : 'text-neutral-500'}`}>
              {vsAvg > 0 ? `+${vsAvg}%` : `${vsAvg}%`} {t('exploreCities:ui.cityDashboard.vsCityAvg', 'vs city avg')}
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-500">
              <span>+{suburb.stats.priceGrowthYoY}{t('exploreCities:ui.cityDashboard.yoy', '% YoY')}</span>
              <span>{suburb.stats.demandScore}/100 demand</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default SuburbListGrid;
