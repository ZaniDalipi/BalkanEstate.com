import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters, SellerType } from '@/src/shared/types/models';
import { bedroomOptionLabel } from '@/src/shared/property/bedroomFilter';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import type { OnFilterChange } from '../propertyListProps';
import FilterButtonGroup from './FilterButtonGroup';

const atLeast = (n: number) => ({ value: n, label: `${n}+` });

/** Rooms, seller and property type, as rows of pills. */
const RoomFilters: React.FC<{ filters: Filters; onFilterChange: OnFilterChange }> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  const any = { value: null, label: t('search:options.any') };
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FilterButtonGroup
          label={t('search:filters.bedrooms')}
          icon="bed"
          options={[any, ...[1, 2, 3, 4].map(n => ({ value: n, label: bedroomOptionLabel(n, filters) }))]}
          selectedValue={filters.beds}
          onChange={(value) => onFilterChange('beds', value)}
        />
        <FilterButtonGroup
          label={t('search:filters.bathrooms')}
          icon="bath"
          options={[any, atLeast(1), atLeast(2), atLeast(3)]}
          selectedValue={filters.baths}
          onChange={(value) => onFilterChange('baths', value)}
        />
        <FilterButtonGroup
          label={t('search:filters.livingRooms')}
          icon="sofa"
          options={[any, atLeast(1), atLeast(2)]}
          selectedValue={filters.livingRooms}
          onChange={(value) => onFilterChange('livingRooms', value)}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FilterButtonGroup
          label={t('search:filters.listingType')}
          icon="listingType"
          options={[
            { value: 'any', label: t('search:listingTypes.any') },
            { value: 'agent', label: t('search:listingTypes.agent') },
            { value: 'private', label: t('search:listingTypes.private') },
          ]}
          selectedValue={filters.sellerType}
          onChange={(value) => onFilterChange('sellerType', (value as SellerType) || 'any')}
        />
        <FilterButtonGroup
          label={t('search:filters.propertyType')}
          icon="home"
          options={[
            { value: 'any', label: t('search:propertyTypes.any') },
            ...PROPERTY_TYPE_OPTIONS.map(option => ({ value: option.value, label: t(`search:${option.labelKey}`, option.fallback) })),
          ]}
          selectedValue={filters.propertyType}
          onChange={(value) => onFilterChange('propertyType', (value as Filters['propertyType']) || 'any')}
        />
      </div>
    </>
  );
};

/** Kitchens and parking spaces: at least how many. */
export const FacilityCounts: React.FC<{ filters: Filters; onFilterChange: OnFilterChange }> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  const any = { value: null, label: t('search:options.any') };
  return (
    <>
      <FilterButtonGroup
        label={t('search:filters.kitchens', 'Kitchens')}
        icon="kitchen"
        options={[any, atLeast(1), atLeast(2)]}
        selectedValue={filters.minKitchens ?? null}
        onChange={(value) => onFilterChange('minKitchens', value)}
      />
      <FilterButtonGroup
        label={t('search:filters.parkingSpaces')}
        icon="car"
        options={[any, atLeast(1), atLeast(2), atLeast(3)]}
        selectedValue={filters.minParking}
        onChange={(value) => onFilterChange('minParking', value)}
      />
    </>
  );
};

export default RoomFilters;
