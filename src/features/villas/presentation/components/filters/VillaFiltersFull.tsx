import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import { BATH_STEPS, BED_STEPS } from '../../../domain/villaFilterOptions';
import type { VillaFilterControls } from '../../hooks/filters/useVillaFilterControls';
import ViewTypeChips from './ViewTypeChips';
import AmenityFilterChips from './AmenityFilterChips';
import CountStepChips from './CountStepChips';
import VillaPriceRange from './VillaPriceRange';
import { FULL_LABEL, FULL_SELECT } from './filterStyles';

interface Props {
  c: VillaFilterControls;
  onSearch: () => void;
  onReset: () => void;
  onSaveSearch?: () => void;
  isSaving?: boolean;
}

const CHIP_SIZE = ' text-xs px-3 py-1.5';

/** Phone sheet: the same filters laid out vertically, with Search, Save and Reset. */
const VillaFiltersFull: React.FC<Props> = ({ c, onSearch, onReset, onSaveSearch, isSaving }) => {
  const { t } = useTranslation(['villas', 'common', 'search', 'rental']);
  const { filters, onFilterChange } = c;
  return (
    <div className="space-y-5 p-4 pb-6">
      <div>
        <label className={FULL_LABEL}>{t('villas:filters.viewType', 'Setting')}</label>
        <div className="flex flex-wrap gap-2"><ViewTypeChips c={c} size={CHIP_SIZE} /></div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={FULL_LABEL}>{t('villas:filters.country', 'Country')}</label>
          <select value={filters.country} onChange={(e) => onFilterChange('country', e.target.value)} className={FULL_SELECT}>
            <option value="any">{t('villas:filters.allCountries', 'All Countries')}</option>
            {Object.entries(BALKAN_COUNTRIES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </div>
        <div>
          <label className={FULL_LABEL}>{t('villas:filters.minBeds', 'Bedrooms')}</label>
          <div className="flex gap-2">
            <CountStepChips steps={BED_STEPS} value={filters.beds} onPick={n => onFilterChange('beds', n)} icon="bed" variant="full" />
          </div>
        </div>
      </div>

      <div>
        <label className={FULL_LABEL}>{t('villas:filters.bathrooms', 'Bathrooms')}</label>
        <div className="flex gap-2">
          <CountStepChips steps={BATH_STEPS} value={filters.baths} onPick={n => onFilterChange('baths', n)} icon="bath" variant="full" />
        </div>
      </div>

      <VillaPriceRange c={c} />

      <div>
        <label className={FULL_LABEL}>{t('villas:filters.amenities', 'Premium Amenities')}</label>
        <div className="flex flex-wrap gap-2"><AmenityFilterChips c={c} size={CHIP_SIZE} /></div>
      </div>

      <div>
        <label className={FULL_LABEL}>{t('villas:filters.furnishing', 'Furnishing')}</label>
        <select
          value={filters.furnishing}
          onChange={(e) => onFilterChange('furnishing', e.target.value as Filters['furnishing'])}
          className={FULL_SELECT}
        >
          <option value="any">{t('common:any', 'Any')}</option>
          <option value="furnished">{t('rental:furnishing.furnished', 'Furnished')}</option>
          <option value="semi-furnished">{t('rental:furnishing.semi-furnished', 'Semi-furnished')}</option>
          <option value="unfurnished">{t('rental:furnishing.unfurnished', 'Unfurnished')}</option>
        </select>
      </div>

      <div className="flex flex-col gap-2.5 pt-1">
        <Button variant="cool" onClick={() => onSearch()} className="w-full text-sm font-semibold rounded-xl py-3">
          {t('villas:filters.search', 'Search Villas')}
        </Button>
        {onSaveSearch && (
          <button
            onClick={onSaveSearch}
            disabled={isSaving}
            className="w-full py-2.5 px-4 border border-[var(--color-primary)] text-[var(--color-primary)] rounded-xl text-sm font-semibold bg-white hover:bg-[var(--color-primary)]/5 transition-colors disabled:opacity-50"
          >
            {isSaving ? t('search:saving', 'Saving…') : t('search:saveSearch', 'Save Search')}
          </button>
        )}
        <button onClick={onReset} className="text-sm text-gray-400 hover:text-gray-600 py-2 transition-colors text-center">
          {t('villas:filters.reset', 'Reset all filters')}
        </button>
      </div>
    </div>
  );
};

export default VillaFiltersFull;
