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
}

/** Phone sheet: one field per row, then the status switch, sort and actions. */
const RentalFiltersFull: React.FC<Props> = ({ f, onSearch, onReset, onSaveSearch, isSaving }) => {
  const { t } = useTranslation(['rental', 'search']);
  const { filters, onFilterChange } = f;
  return (
    <div className="space-y-3 p-4">
      <RentalFilterField icon="globe" label={t('rental:filters.country')} variant="full">
        <select value={filters.country} onChange={(e) => onFilterChange('country', e.target.value)} className={RENTAL_SELECT}><CountryOptions /></select>
      </RentalFilterField>

      <div className="grid grid-cols-2 gap-2">
        <RentalFilterField icon="cash" label={t('rental:filters.minRent')} variant="full">
          <RentPriceInput f={f} field="minPrice" placeholder="0" variant="full" />
        </RentalFilterField>
        <RentalFilterField icon="cash" label={t('rental:filters.maxRent')} variant="full">
          <RentPriceInput f={f} field="maxPrice" placeholder={t('rental:filters.noLimit')} variant="full" />
        </RentalFilterField>
      </div>

      <RentalFilterField icon="home" label={t('rental:filters.propertyType')} variant="full">
        <select value={filters.propertyType} onChange={(e) => onFilterChange('propertyType', e.target.value)} className={RENTAL_SELECT}><PropertyTypeOptions /></select>
      </RentalFilterField>

      <div className="grid grid-cols-2 gap-2">
        <RentalFilterField icon="bed" label={t('rental:filters.minBeds')} variant="full">
          <select value={filters.beds ?? ''} onChange={(e) => f.setNumber('beds', e.target.value)} className={RENTAL_SELECT}><BedOptions filters={filters} /></select>
        </RentalFilterField>
        <RentalFilterField icon="bath" label={t('rental:filters.minBaths')} variant="full">
          <select value={filters.baths ?? ''} onChange={(e) => f.setNumber('baths', e.target.value)} className={RENTAL_SELECT}><BathOptions /></select>
        </RentalFilterField>
      </div>

      <RentalFilterField icon="sofa" label={t('rental:filters.furnishing')} variant="full">
        <select value={filters.furnishing} onChange={(e) => onFilterChange('furnishing', e.target.value as Filters['furnishing'])} className={RENTAL_SELECT}><FurnishingOptions /></select>
      </RentalFilterField>

      <div className="flex flex-wrap gap-2"><RentalSwitches f={f} variant="full" /></div>

      <ListingStatusToggle
        value={filters.saleStatus}
        onChange={(value) => onFilterChange('saleStatus', value)}
        label={t('rental:filters.status', 'Show')}
        optionLabels={f.statusLabels}
        hint={t('rental:filters.statusHint', 'Rented homes show the rent they were let for — open one to compare rents around it.')}
      />

      <RentalFilterField icon="sliders" label={t('rental:filters.sortBy')} variant="full">
        <select value={filters.sortBy} onChange={(e) => onFilterChange('sortBy', e.target.value as Filters['sortBy'])} className={RENTAL_SELECT}><SortOptions /></select>
      </RentalFilterField>

      <div className="flex gap-2 pt-1">
        <Button variant="cool" onClick={() => onSearch()} className="flex-1 text-sm font-semibold rounded-xl">
          {t('rental:filters.search')}
        </Button>
        {onSaveSearch && (
          <button
            onClick={onSaveSearch}
            disabled={isSaving}
            className="flex-1 py-2.5 px-4 border border-primary text-primary rounded-xl text-sm font-semibold bg-white hover:bg-primary/5 transition-colors disabled:opacity-50"
          >
            {isSaving ? t('search:saving', 'Saving...') : t('search:saveSearch', 'Save Search')}
          </button>
        )}
        <button onClick={onReset} className="text-sm text-gray-400 hover:text-gray-600 py-2 px-3 transition-colors">
          {t('rental:filters.reset')}
        </button>
      </div>
    </div>
  );
};

export default RentalFiltersFull;
