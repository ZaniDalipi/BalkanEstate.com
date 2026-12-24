import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EnergyRating, Filters, FurnishingStatus, HeatingType, Orientation, PropertyCondition, ViewType } from '@/src/shared/types/models';
import {
  CONDITION_OPTIONS, CONSTRUCTION_OPTIONS, ENERGY_OPTIONS, FURNISHING_OPTIONS, HEATING_OPTIONS, ORIENTATION_OPTIONS, VIEW_OPTIONS,
} from '../../../../domain/filterOptions';
import type { OnFilterChange } from '../propertyListProps';
import RoomFilters, { FacilityCounts } from './RoomFilters';
import NumberPair from './NumberPair';
import SelectFilter from './SelectFilter';
import { AmenitySwitches, AmenityTags, DistanceFilters } from './AmenityFilters';

/** The folded part of the form, in the order it has always shown. */
const AdvancedFilters: React.FC<{ filters: Filters; onFilterChange: OnFilterChange }> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div className="pt-4 space-y-4 animate-fade-in">
      <RoomFilters filters={filters} onFilterChange={onFilterChange} />
      <NumberPair
        label={t('search:filters.yearBuilt')}
        icon="calendar"
        min={{ placeholder: t('search:filters.minYear'), value: filters.minYearBuilt || '', onChange: (v) => onFilterChange('minYearBuilt', v) }}
        max={{ placeholder: t('search:filters.maxYear'), value: filters.maxYearBuilt || '', onChange: (v) => onFilterChange('maxYearBuilt', v) }}
      />
      <SelectFilter
        label={t('search:filters.constructionStatus', 'Construction')}
        icon="wrench"
        value={filters.constructionStatus ?? 'any'}
        options={CONSTRUCTION_OPTIONS}
        onChange={(v) => onFilterChange('constructionStatus', v as NonNullable<Filters['constructionStatus']>)}
      />
      <FacilityCounts filters={filters} onFilterChange={onFilterChange} />
      <SelectFilter label={t('search:filters.furnishing')} icon="sofa" value={filters.furnishing} options={FURNISHING_OPTIONS}
        onChange={(v) => onFilterChange('furnishing', v as FurnishingStatus)} />
      <SelectFilter label={t('search:filters.heating')} icon="flame" value={filters.heatingType} options={HEATING_OPTIONS}
        onChange={(v) => onFilterChange('heatingType', v as HeatingType)} />
      <SelectFilter label={t('search:filters.condition')} icon="wrench" value={filters.condition} options={CONDITION_OPTIONS}
        onChange={(v) => onFilterChange('condition', v as PropertyCondition)} />
      <SelectFilter label={t('search:filters.viewType')} icon="mountain" value={filters.viewType} options={VIEW_OPTIONS}
        onChange={(v) => onFilterChange('viewType', v as ViewType)} />
      <SelectFilter label={t('search:filters.energyRating')} icon="bolt" value={filters.energyRating} options={ENERGY_OPTIONS}
        onChange={(v) => onFilterChange('energyRating', v as EnergyRating)} />
      <SelectFilter label={t('search:filters.orientation', 'Orientation')} icon="sun" value={filters.orientation ?? 'any'} options={ORIENTATION_OPTIONS}
        onChange={(v) => onFilterChange('orientation', v as Orientation)} />
      <NumberPair
        label={t('search:filters.floorNumber')}
        icon="building"
        min={{ placeholder: t('search:filters.min'), value: filters.minFloorNumber !== null ? filters.minFloorNumber : '', onChange: (v) => onFilterChange('minFloorNumber', v) }}
        max={{ placeholder: t('search:filters.max'), value: filters.maxFloorNumber !== null ? filters.maxFloorNumber : '', onChange: (v) => onFilterChange('maxFloorNumber', v) }}
      />
      <AmenitySwitches filters={filters} onFilterChange={onFilterChange} />
      <DistanceFilters filters={filters} onFilterChange={onFilterChange} />
      <AmenityTags filters={filters} onFilterChange={onFilterChange} />
    </div>
  );
};

export default AdvancedFilters;
