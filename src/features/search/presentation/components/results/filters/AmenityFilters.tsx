import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { amenityAlternatives, amenityLabel } from '@/src/shared/property/amenityMatch';
import { AMENITY_SWITCHES, DISTANCE_FIELDS } from '../../../../domain/filterOptions';
import { SoftIcon } from '@/src/shared/illustrations';
import type { OnFilterChange } from '../propertyListProps';
import FilterLabel from './FilterLabel';
import { AmenityToggle } from './AmenityToggle';
import { SpaceFilterToggles } from './SpaceFilterToggles';
import { FILTER_INPUT } from './filterInput';

type Props = { filters: Filters; onFilterChange: OnFilterChange };

const Panel: React.FC<{ title: string; icon?: 'pin'; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="space-y-2 p-3 bg-neutral-50 rounded-lg">
    <h4 className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 mb-2">{icon && <SoftIcon name={icon} className="w-5 h-5" />}{title}</h4>
    {children}
  </div>
);

/** Yes / any / no for each recorded feature. */
export const AmenitySwitches: React.FC<Props> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <Panel title={t('search:amenities.title')}>
      <SpaceFilterToggles filters={filters} onFilterChange={onFilterChange} />
      {AMENITY_SWITCHES.map(s => (
        <AmenityToggle key={s.field} label={t(s.label)} icon={s.icon} value={filters[s.field]} onChange={(value) => onFilterChange(s.field, value)} t={(k) => t(k)} />
      ))}
    </Panel>
  );
};

/** The furthest a home may be from the centre, the sea, a school and a hospital, in km. */
export const DistanceFilters: React.FC<Props> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <Panel title={t('search:distance.title')} icon="pin">
      <div className="grid grid-cols-2 gap-2">
        {DISTANCE_FIELDS.map(d => (
          <div key={d.field}>
            <FilterLabel icon={d.icon}>{t(d.label)}</FilterLabel>
            <input
              type="number"
              placeholder={t('search:distance.maxKm')}
              value={filters[d.field] !== null ? filters[d.field] as number : ''}
              onChange={(e) => onFilterChange(d.field, e.target.value ? parseFloat(e.target.value) : null)}
              className={FILTER_INPUT}
              step="0.1"
            />
          </div>
        ))}
      </div>
    </Panel>
  );
};

/** Free-text amenity tags: Enter adds one (lower case, once), × removes it. */
export const AmenityTags: React.FC<Props> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  const add = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const input = e.currentTarget;
    const value = input.value.trim().toLowerCase();
    if (value && !filters.amenities.includes(value)) onFilterChange('amenities', [...filters.amenities, value]);
    input.value = '';
  };
  return (
    <Panel title={t('search:amenities.title')}>
      <div>
        <input type="text" placeholder={t('search:amenities.placeholder')} onKeyDown={add} className={FILTER_INPUT} />
        {filters.amenities.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {filters.amenities.map((amenity) => (
              <div key={amenity} className="flex items-center gap-1 bg-primary-light text-primary-dark text-xs font-semibold px-2 py-1 rounded-full">
                <span title={amenityAlternatives(amenity).join(' · ')}>#{amenityLabel(amenity)}</span>
                <button
                  type="button"
                  onClick={() => onFilterChange('amenities', filters.amenities.filter(a => a !== amenity))}
                  className="text-primary-dark/70 hover:text-primary-dark"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
};
