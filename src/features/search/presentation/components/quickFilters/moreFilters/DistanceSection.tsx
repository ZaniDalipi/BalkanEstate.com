import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import FilterSelect from './FilterSelect';
import SectionTitle from './SectionTitle';
import { DISTANCE_FIELDS, DISTANCE_KM } from './moreFilterFields';

interface DistanceSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

/** How far it may be from the sea, the centre, a school and a hospital. */
const DistanceSection: React.FC<DistanceSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  const options = DISTANCE_KM.map((km) => ({
    value: km,
    label: t('mapQuickFilters.withinKm', { count: km, defaultValue: 'Within {{count}} km' }),
  }));
  return (
    <section>
      <SectionTitle>{t('mapQuickFilters.distance', 'Distance')}</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {DISTANCE_FIELDS.map((field) => (
          <FilterSelect
            key={field.key}
            label={t(field.labelKey, field.fallback)}
            value={filters[field.key] as (typeof DISTANCE_KM)[number] | null}
            options={options}
            onChange={(km) => onFiltersChange({ [field.key]: km })}
          />
        ))}
      </div>
    </section>
  );
};

export default DistanceSection;
