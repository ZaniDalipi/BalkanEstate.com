import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EnergyRating, Filters, FurnishingStatus, HeatingType, Orientation, PropertyCondition } from '@/src/shared/types/models';
import { ORIENTATION_OPTIONS } from '../../../../domain/orientationOptions';
import FilterSelect from './FilterSelect';
import RangeFields from './RangeFields';
import SectionTitle from './SectionTitle';
import { PARKING_CHOICES } from './moreFilterFields';

interface BuildingSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

type Options<V extends string | number> = readonly { value: V; label: string }[];

const CONDITIONS: readonly Exclude<PropertyCondition, 'any'>[] = ['new', 'excellent', 'good', 'fair', 'needs-renovation'];
const FURNISHING: readonly Exclude<FurnishingStatus, 'any'>[] = ['furnished', 'semi-furnished', 'unfurnished'];
const HEATING: readonly Exclude<HeatingType, 'any'>[] = ['central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none'];
const ENERGY: readonly Exclude<EnergyRating, 'any'>[] = ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** `'any'` (or nothing) from a dropdown's "Any". */
const orAny = <V extends string>(value: V | null): V | 'any' => value ?? 'any';
const unlessAny = <V extends string>(value: V | 'any' | undefined): V | null => (value && value !== 'any' ? (value as V) : null);

/** Parking, floor, and how the place is built, kept and fitted. */
const BuildingSection: React.FC<BuildingSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  const keyed = <V extends string>(values: readonly V[], prefix: string): Options<V> =>
    values.map((value) => ({ value, label: t(`${prefix}.${value}`, value) }));

  return (
    <section className="space-y-4">
      <SectionTitle>{t('mapQuickFilters.building', 'Building')}</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <FilterSelect
          label={t('filters.parkingSpaces', 'Parking Spaces')}
          value={filters.minParking}
          options={PARKING_CHOICES.map((n) => ({ value: n, label: `${n}+` }))}
          onChange={(minParking) => onFiltersChange({ minParking })}
        />
        <FilterSelect
          label={t('filters.constructionStatus', 'Construction')}
          value={unlessAny(filters.constructionStatus)}
          options={[
            { value: 'ready', label: t('constructionOptions.ready', 'Ready to move in') },
            { value: 'under-construction', label: t('constructionOptions.underConstruction', 'Under construction') },
          ]}
          onChange={(value) => onFiltersChange({ constructionStatus: orAny(value) as Filters['constructionStatus'] })}
        />
        <FilterSelect
          label={t('filters.condition', 'Condition')}
          value={unlessAny(filters.condition)}
          options={keyed(CONDITIONS, 'conditionOptions')}
          onChange={(value) => onFiltersChange({ condition: orAny(value) })}
        />
        <FilterSelect
          label={t('filters.furnishing', 'Furnishing')}
          value={unlessAny(filters.furnishing)}
          options={keyed(FURNISHING, 'furnishingOptions')}
          onChange={(value) => onFiltersChange({ furnishing: orAny(value) })}
        />
        <FilterSelect
          label={t('filters.heating', 'Heating Type')}
          value={unlessAny(filters.heatingType)}
          options={keyed(HEATING, 'heatingOptions')}
          onChange={(value) => onFiltersChange({ heatingType: orAny(value) })}
        />
        <FilterSelect
          label={t('filters.energyRating', 'Energy Rating')}
          value={unlessAny(filters.energyRating)}
          options={ENERGY.map((value) => ({ value, label: value }))}
          onChange={(value) => onFiltersChange({ energyRating: orAny(value) })}
        />
        <FilterSelect
          label={t('filters.orientation', 'Orientation')}
          value={unlessAny<Exclude<Orientation, 'any'>>(filters.orientation)}
          options={ORIENTATION_OPTIONS.map((o) => ({ value: o.value, label: t(`orientationOptions.${o.value}`, o.fallback) }))}
          onChange={(value) => onFiltersChange({ orientation: orAny(value) })}
        />
      </div>
      <RangeFields
        title={t('filters.floorNumber', 'Floor Number')}
        min={filters.minFloorNumber}
        max={filters.maxFloorNumber}
        onApply={(minFloorNumber, maxFloorNumber) => onFiltersChange({ minFloorNumber, maxFloorNumber })}
      />
    </section>
  );
};

export default BuildingSection;
