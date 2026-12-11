import React from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LOCATIONS } from '@/utils/balkanLocations';
import { BATH_STEPS, BED_STEPS } from '../../../domain/villaFilterOptions';
import type { VillaFilterControls } from '../../hooks/filters/useVillaFilterControls';
import ViewTypeChips from './ViewTypeChips';
import AmenityFilterChips from './AmenityFilterChips';
import CountStepChips from './CountStepChips';
import { ROW_DIVIDER } from './filterStyles';

interface Props {
  c: VillaFilterControls;
  onReset: () => void;
  onSaveSearch?: () => void;
  isSaving?: boolean;
  hideActions?: boolean;
}

/** Desktop: a single horizontally scrolling row of chips, steps, country and price. */
const VillaFiltersCompact: React.FC<Props> = ({ c, onReset, onSaveSearch, isSaving, hideActions }) => {
  const { t } = useTranslation(['villas', 'search']);
  const { filters, onFilterChange } = c;
  return (
    <div
      className="flex items-center gap-0 h-[52px] px-3 overflow-x-auto"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' } as React.CSSProperties}
    >
      <div className="flex items-center gap-1.5 flex-shrink-0"><ViewTypeChips c={c} /></div>
      <div className={ROW_DIVIDER} />
      <div className="flex items-center gap-1.5 flex-shrink-0"><AmenityFilterChips c={c} /></div>
      <div className={ROW_DIVIDER} />
      <div className="flex items-center gap-1 flex-shrink-0">
        <CountStepChips steps={BED_STEPS} value={filters.beds} onPick={n => onFilterChange('beds', n)} icon="bed" variant="compact" />
      </div>
      <div className={ROW_DIVIDER} />
      <div className="flex items-center gap-1 flex-shrink-0">
        <CountStepChips steps={BATH_STEPS} value={filters.baths} onPick={n => onFilterChange('baths', n)} icon="bath" variant="compact" />
      </div>
      <div className={ROW_DIVIDER} />

      <select
        value={filters.country}
        onChange={(e) => onFilterChange('country', e.target.value)}
        className="flex-shrink-0 glass-select text-[11px] h-7 px-2 py-0 w-[88px] rounded-lg"
        aria-label={t('villas:filters.country', 'Country')}
      >
        <option value="any">{t('villas:filters.allCountries', 'All')}</option>
        {BALKAN_LOCATIONS.map(country => (
          <option key={country.code} value={country.name}>{country.name}</option>
        ))}
      </select>

      {(['minPrice', 'maxPrice'] as const).map(key => (
        <input
          key={key}
          type="number"
          inputMode="numeric"
          min={0}
          placeholder={`${c.currencySymbol} ${key === 'minPrice' ? 'min' : 'max'}`}
          value={filters[key] ?? ''}
          onChange={(e) => c.setPrice(key, e.target.value)}
          aria-invalid={c.priceInvalid}
          className={`flex-shrink-0 glass-input text-[11px] h-7 px-2 py-0 w-[72px] rounded-lg ml-1.5${c.priceRing}`}
          aria-label={key === 'minPrice'
            ? t('villas:filters.minRentPerNight', 'Min price per night')
            : t('villas:filters.maxRentPerNight', 'Max price per night')}
        />
      ))}

      {!hideActions && <div className={ROW_DIVIDER} />}

      {/* Reset — only if active filters */}
      {!hideActions && c.hasActiveFilters && (
        <button
          onClick={onReset}
          className="flex-shrink-0 text-[11px] text-red-400 hover:text-red-600 whitespace-nowrap transition-colors px-1.5 py-1 rounded-lg hover:bg-red-50 mr-1.5 border border-red-200 font-medium"
        >
          ✕ {t('villas:filters.reset', 'Reset')}
        </button>
      )}

      {!hideActions && onSaveSearch && (
        <button
          onClick={onSaveSearch}
          disabled={isSaving}
          className="flex-shrink-0 text-[11px] text-[var(--color-primary)] hover:text-[var(--color-primary)]/70 whitespace-nowrap transition-colors px-1.5 py-1 border border-[var(--color-primary)]/30 rounded-lg hover:bg-[var(--color-primary)]/5 disabled:opacity-50"
        >
          {isSaving ? t('search:saving', 'Saving…') : t('search:saveSearch', 'Save Search')}
        </button>
      )}
    </div>
  );
};

export default VillaFiltersCompact;
