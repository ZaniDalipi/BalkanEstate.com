import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import RangeFields from './RangeFields';

interface SizeSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

const grouped = (value: number) => value.toLocaleString('de-DE');

/** Area, price per m² and year built, each a min–max pair. */
const SizeSection: React.FC<SizeSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  return (
    <section className="space-y-4">
      <RangeFields
        title={t('filters.areaRange', 'Area (m²)')}
        unit="m²"
        format={grouped}
        min={filters.minSqft}
        max={filters.maxSqft}
        onApply={(minSqft, maxSqft) => onFiltersChange({ minSqft, maxSqft })}
      />
      <RangeFields
        title={t('filters.pricePerSqm', 'Price per m²')}
        unit="€"
        format={grouped}
        min={filters.minPricePerSqm}
        max={filters.maxPricePerSqm}
        onApply={(minPricePerSqm, maxPricePerSqm) => onFiltersChange({ minPricePerSqm, maxPricePerSqm })}
      />
      <RangeFields
        title={t('filters.yearBuilt', 'Year Built')}
        min={filters.minYearBuilt}
        max={filters.maxYearBuilt}
        onApply={(minYearBuilt, maxYearBuilt) => onFiltersChange({ minYearBuilt, maxYearBuilt })}
      />
    </section>
  );
};

export default SizeSection;
