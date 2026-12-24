import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { EventFilterChips } from '@/src/features/listing-events';
import ListingStatusToggle from '@/src/shared/components/ui/ListingStatusToggle';
import UniversalSearchBox from '../../universal/UniversalSearchBox';
import type { Suggestion } from '../../../../domain/suggestion';
import { DAYS_LISTED_OPTIONS } from '../../../../domain/filterOptions';
import type { OnFilterChange } from '../propertyListProps';
import FilterLabel from './FilterLabel';
import RangeFilter from './RangeFilter';
import SelectFilter from './SelectFilter';
import PriceChangeButtons from './PriceChangeButtons';

/** The filters always shown: place, price, area, price per m², age, status, price changes, events. */
const BasicFilters: React.FC<{
  filters: Filters;
  onFilterChange: OnFilterChange;
  onSearchClick: () => void;
  onSelectSuggestion?: (suggestion: Suggestion) => void;
}> = ({ filters, onFilterChange, onSearchClick, onSelectSuggestion }) => {
  const { t } = useTranslation(['search', 'common']);
  const pricePerSqm = t('search:filters.pricePerSqm', 'Price per m²');
  return (
    <>
      <div className="relative">
        <FilterLabel icon="pin">{t('search:searchLocation')}</FilterLabel>
        <UniversalSearchBox
          value={filters.query}
          onValueChange={(value) => onFilterChange('query', value)}
          onSelect={onSelectSuggestion ?? (() => {})}
          onSubmit={() => onSearchClick()}
          country={filters.country !== 'any' ? filters.country : undefined}
          inputClassName="text-xs"
          aria-label={t('search:searchLocation')}
        />
      </div>

      <RangeFilter
        label={t('search:filters.priceRange')}
        icon="cash"
        prefix="€"
        padClass="pl-7"
        min={{ value: filters.minPrice, onChange: (v) => onFilterChange('minPrice', v) }}
        max={{ value: filters.maxPrice, onChange: (v) => onFilterChange('maxPrice', v) }}
      />
      <RangeFilter
        label={t('search:filters.areaRange')}
        icon="area"
        suffix={{ text: 'm²', className: 'text-sm' }}
        padClass="pr-8"
        min={{ value: filters.minSqft, onChange: (v) => onFilterChange('minSqft', v) }}
        max={{ value: filters.maxSqft, onChange: (v) => onFilterChange('maxSqft', v) }}
      />
      <RangeFilter
        label={pricePerSqm}
        icon="ruler"
        suffix={{ text: '€/m²', className: 'text-[10px]' }}
        padClass="pr-12"
        min={{ value: filters.minPricePerSqm, onChange: (v) => onFilterChange('minPricePerSqm', v) }}
        max={{ value: filters.maxPricePerSqm, onChange: (v) => onFilterChange('maxPricePerSqm', v) }}
      />

      <SelectFilter
        label={t('search:filters.daysOnMarket', 'Listed within')}
        icon="calendar"
        value={filters.maxDaysListed !== null ? String(filters.maxDaysListed) : ''}
        options={DAYS_LISTED_OPTIONS}
        onChange={(v) => onFilterChange('maxDaysListed', v ? parseInt(v) : null)}
      />

      {/* Sold homes stay on the site as the area's price history */}
      {filters.listingType !== 'rent' && (
        <ListingStatusToggle
          value={filters.saleStatus}
          onChange={(value) => onFilterChange('saleStatus', value)}
          label={t('search:filters.saleStatus', 'Show')}
          optionLabels={{
            available: t('search:filters.saleStatusAvailable', 'For sale'),
            closed: t('search:filters.saleStatusSold', 'Sold'),
            all: t('search:filters.saleStatusAll', 'Both'),
          }}
          hint={t('search:filters.saleStatusHint', 'Sold homes show their last price and when they sold — open one to see prices around it.')}
        />
      )}

      <PriceChangeButtons filters={filters} onFilterChange={onFilterChange} />
      <EventFilterChips filters={filters} onFilterChange={onFilterChange} />
    </>
  );
};

export default BasicFilters;
