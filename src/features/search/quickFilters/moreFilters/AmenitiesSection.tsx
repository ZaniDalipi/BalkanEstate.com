import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/types';
import { ChevronDownIcon } from '@/constants';
import FilterCheckbox from './FilterCheckbox';
import { AMENITIES_SHOWN, AMENITY_FIELDS, TOUR_360_FIELD, type ToggleField } from './moreFilterFields';

interface AmenitiesSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

/** Amenities (the rest behind "Show more") and tours, each a checkbox that applies at once. */
const AmenitiesSection: React.FC<AmenitiesSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  // A chosen amenity further down keeps the list open, so it is never hidden while on.
  const [expanded, setExpanded] = useState(() => AMENITY_FIELDS.slice(AMENITIES_SHOWN).some((f) => filters[f.key] === true));
  const shown = expanded ? AMENITY_FIELDS : AMENITY_FIELDS.slice(0, AMENITIES_SHOWN);

  const box = (field: ToggleField) => (
    <FilterCheckbox
      key={field.key}
      label={t(field.labelKey, field.fallback)}
      checked={filters[field.key] === true}
      onChange={(on) => onFiltersChange({ [field.key]: on ? true : null })}
    />
  );

  return (
    <>
      <section>
        <h3 className="mb-1 text-sm font-semibold text-neutral-800">{t('amenities.title', 'Amenities')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2">{shown.map(box)}</div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-primary hover:underline"
        >
          <ChevronDownIcon className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          {expanded ? t('mapQuickFilters.showLess', 'Show less') : t('mapQuickFilters.showMore', 'Show more')}
        </button>
      </section>
      <section>
        <h3 className="mb-1 text-sm font-semibold text-neutral-800">{t('mapQuickFilters.tours', 'Tours')}</h3>
        {box(TOUR_360_FIELD)}
      </section>
    </>
  );
};

export default AmenitiesSection;
