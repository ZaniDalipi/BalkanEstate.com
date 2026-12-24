import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import type { SoftIconName } from '@/src/shared/illustrations';
import { AmenityToggle } from './AmenityToggle';

type SpaceFilterKey = 'hasBalcony' | 'hasTerrace' | 'hasBasement';

const SPACES: { key: SpaceFilterKey; labelKey: string; defaultValue: string; icon: SoftIconName }[] = [
  { key: 'hasBalcony', labelKey: 'search:amenities.balcony', defaultValue: 'Balcony', icon: 'balcony' },
  { key: 'hasTerrace', labelKey: 'search:amenities.terrace', defaultValue: 'Terrace', icon: 'sun' },
  { key: 'hasBasement', labelKey: 'search:amenities.basement', defaultValue: 'Basement', icon: 'cube' },
];

export interface SpaceFilterTogglesProps {
  filters: Pick<Filters, 'hasBalcony'> & Partial<Pick<Filters, 'hasTerrace' | 'hasBasement'>>;
  onFilterChange: (key: SpaceFilterKey, value: boolean | null) => void;
}

/** Balcony, terrace and basement filters. A search saved without one reads as "any". */
export const SpaceFilterToggles: React.FC<SpaceFilterTogglesProps> = ({ filters, onFilterChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <>
      {SPACES.map(({ key, labelKey, defaultValue, icon }) => (
        <AmenityToggle
          key={key}
          label={t(labelKey, { defaultValue })}
          icon={icon}
          value={filters[key] ?? null}
          onChange={(value) => onFilterChange(key, value)}
          t={(k) => t(k)}
        />
      ))}
    </>
  );
};

export default SpaceFilterToggles;
