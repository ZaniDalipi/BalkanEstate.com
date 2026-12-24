import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/liquid-glass-button';
import ListingStatusToggle from '@/src/shared/components/ui/ListingStatusToggle';
import type { Filters } from '@/src/shared/types/models';
import type { RentalFilterFields } from '../../hooks/useRentalFilterFields';
import RentalFilterField, { RENTAL_SELECT } from './RentalFilterField';
import RentPriceInput from './RentPriceInput';
import RentalSwitches from './RentalSwitches';
import { BathOptions, BedOptions, CountryOptions, FurnishingOptions, PropertyTypeOptions, SortOptions } from './RentalFilterOptions';

interface Props {
  f: RentalFilterFields;
  onSearch: () => void;
  onReset: () => void;
  onSaveSearch?: () => void;
  isSaving?: boolean;
  hideActions?: boolean;
}

/** Desktop panel: four tight rows, then the switches and actions. */
const RentalFiltersCompact: React.FC<Props> = ({ f, onSearch, onReset, onSaveSearch, isSaving, hideActions }) => {
  const { t } = useTranslation(['rental', 'search']);
  const { filters, onFilterChange } = f;
  return (
    <div className="px-3 py-2 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <RentalFilterField icon="globe" label={t('rental:filters.country')} variant="compact">
          <select value={filters.country} onChange={(e) => onFilterChange('country', e.target.value)} className={RENTAL_SELECT}><CountryOptions /></select>
        </RentalFilterField>
        <RentalFilterField icon="home" label={t('rental:filters.propertyType')} variant="compact">
          <select value={filters.propertyType} onChange={(e) => onFilterChange('propertyType', e.target.value)} className={RENTAL_SELECT}><PropertyTypeOptions /></select>
        </RentalFilterField>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <RentalFilterField icon="cash" label={t('rental:filters.minRent')} variant="compact">
          <RentPriceInput f={f} field="minPrice" placeholder="0" variant="compact" />
        </RentalFilterField>
        <RentalFilterField icon="cash" label={t('rental:filters.maxRent')} variant="compact">
          <RentPriceInput f={f} field="maxPrice" placeholder={t('rental:filters.noLimit')} variant="compact" />
        </RentalFilterField>
        <RentalFilterField icon="bed" label={t('rental:filters.minBeds')} variant="compact">
          <select value={filters.beds ?? ''} onChange={(e) => f.setNumber('beds', e.target.value)} className={RENTAL_SELECT}><BedOptions filters={filters} /></select>
        </RentalFilterField>
        <RentalFilterField icon="bath" label={t('rental:filters.minBaths')} variant="compact">
          <select value={filters.baths ?? ''} onChange={(e) => f.setNumber('baths', e.target.value)} className={RENTAL_SELECT}><BathOptions /></select>
        </RentalFilterField>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <RentalFilterField icon="sofa" label={t('rental:filters.furnishing')} variant="compact">
          <select value={filters.furnishing} onChange={(e) => onFilterChange('furnishing', e.target.value as Filters['furnishing'])} className={RENTAL_SELECT}><FurnishingOptions /></select>
        </RentalFilterField>
        <RentalFilterField icon="sliders" label={t('rental:filters.sortBy')} variant="compact">
          <select value={filters.sortBy} onChange={(e) => onFilterChange('sortBy', e.target.value as Filters['sortBy'])} className={RENTAL_SELECT}><SortOptions /></select>
        </RentalFilterField>
      </div>

      {/* Available / rented — homes that are let stay as the area's rent history */}
      <ListingStatusToggle
        value={filters.saleStatus}
        onChange={(value) => onFilterChange('saleStatus', value)}
        label={t('rental:filters.status', 'Show')}
        optionLabels={f.statusLabels}
        showLabel={false}
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3"><RentalSwitches f={f} variant="compact" /></div>
        {!hideActions && <div className="flex items-center gap-2">
          <button onClick={onReset} className="text-[11px] text-gray-400 hover:text-gray-600 py-1.5 transition-colors whitespace-nowrap">
            {t('rental:filters.reset')}
          </button>
          {onSaveSearch && (
            <button
              onClick={onSaveSearch}
              disabled={isSaving}
              className="text-[11px] text-primary hover:text-primary-dark py-1.5 px-2 border border-primary/30 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
            </button>
          )}
          <Button variant="cool" size="sm" onClick={() => onSearch()} className="text-xs font-semibold whitespace-nowrap rounded-xl">
            {t('rental:filters.search')}
          </Button>
        </div>}
      </div>
    </div>
  );
};

export default RentalFiltersCompact;
