import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import type { OnFilterChange } from '../propertyListProps';

const BUTTONS = [
  {
    field: 'hasDiscount', label: 'search:filters.priceReduced', fallback: 'Price Reduced',
    on: 'bg-red-50 border-red-300 text-red-700', arrow: 'M19 14l-7 7m0 0l-7-7m7 7V3',
  },
  {
    field: 'hasPriceIncrease', label: 'search:filters.priceIncreased', fallback: 'Price Increased',
    on: 'bg-amber-50 border-amber-300 text-amber-700', arrow: 'M5 10l7-7m0 0l7 7m-7-7v18',
  },
] as const;

/** "Price reduced" / "Price increased": each on, or off (any). */
const PriceChangeButtons: React.FC<{ filters: Filters; onFilterChange: OnFilterChange }> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div className="flex gap-2">
      {BUTTONS.map(b => {
        const on = filters[b.field] === true;
        return (
          <button
            key={b.field}
            type="button"
            onClick={() => onFilterChange(b.field, on ? null : true)}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${
              on ? b.on : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d={b.arrow} />
            </svg>
            {t(b.label, b.fallback)}
          </button>
        );
      })}
    </div>
  );
};

export default PriceChangeButtons;
