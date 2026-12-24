import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { ChevronDownIcon } from '@/src/shared/icons';
import FeatureTile from './FeatureTile';
import FilterCheckbox from './FilterCheckbox';
import SectionTitle from './SectionTitle';
import { AMENITIES_SHOWN, AMENITY_FIELDS, TOUR_360_FIELD, VIEW_CHOICES } from './moreFilterFields';

interface AmenitiesSectionProps {
  filters: Filters;
  onFiltersChange: (patch: Partial<Filters>) => void;
}

/** Must-have amenities and a view as icon tiles, then tours; each applies at once. */
const AmenitiesSection: React.FC<AmenitiesSectionProps> = ({ filters, onFiltersChange }) => {
  const { t } = useTranslation('search');
  // A chosen amenity further down keeps the tiles open, so it is never hidden while on.
  const [expanded, setExpanded] = useState(() => AMENITY_FIELDS.slice(AMENITIES_SHOWN).some((f) => filters[f.key] === true));
  const shown = expanded ? AMENITY_FIELDS : AMENITY_FIELDS.slice(0, AMENITIES_SHOWN);

  return (
    <>
      <section>
        <SectionTitle>{t('mapQuickFilters.popularAmenities', 'Popular amenities')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {shown.map((field) => (
            <FeatureTile
              key={field.key}
              icon={field.icon}
              label={t(field.labelKey, field.fallback)}
              selected={filters[field.key] === true}
              onToggle={() => onFiltersChange({ [field.key]: filters[field.key] === true ? null : true })}
            />
          ))}
        </div>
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
        <SectionTitle>{t('mapQuickFilters.views', 'Views')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {VIEW_CHOICES.map((view) => (
            <FeatureTile
              key={view.value}
              icon={view.icon}
              label={t(view.labelKey, view.fallback)}
              selected={filters.viewType === view.value}
              onToggle={() => onFiltersChange({ viewType: filters.viewType === view.value ? 'any' : view.value })}
            />
          ))}
        </div>
      </section>
      <section>
        <SectionTitle>{t('mapQuickFilters.tours', 'Tours')}</SectionTitle>
        <FilterCheckbox
          label={t(TOUR_360_FIELD.labelKey, TOUR_360_FIELD.fallback)}
          checked={filters.has360Tour === true}
          onChange={(on) => onFiltersChange({ has360Tour: on ? true : null })}
        />
      </section>
    </>
  );
};

export default AmenitiesSection;
