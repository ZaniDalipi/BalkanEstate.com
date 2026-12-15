import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { AMENITY_CHIPS, FLAG_CHIPS } from '../../../domain/villaFilterOptions';
import type { VillaFilterControls } from '../../hooks/filters/useVillaFilterControls';
import { CHIP_ACTIVE, CHIP_BASE, CHIP_INACTIVE } from './filterStyles';

/** Pool and garden switches, then the amenity tags. */
const AmenityFilterChips: React.FC<{ c: VillaFilterControls; size?: string }> = ({ c, size = '' }) => {
  const { t } = useTranslation(['villas']);
  return (
    <>
      {FLAG_CHIPS.map(({ key, labelKey, defaultLabel, icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => c.toggleFlag(key)}
          className={`${CHIP_BASE}${size} ${c.isFlagOn(key) ? CHIP_ACTIVE : CHIP_INACTIVE}`}
        >
          <SoftIcon name={icon} className="w-4 h-4" />
          <span>{t(`villas:${labelKey}`, defaultLabel)}</span>
        </button>
      ))}
      {AMENITY_CHIPS.map(({ tag, labelKey, defaultLabel, icon }) => (
        <button
          key={tag}
          type="button"
          onClick={() => c.toggleAmenity(tag)}
          className={`${CHIP_BASE}${size} ${c.activeAmenities.includes(tag) ? CHIP_ACTIVE : CHIP_INACTIVE}`}
        >
          <SoftIcon name={icon} className="w-4 h-4" />
          <span>{t(`villas:${labelKey}`, defaultLabel)}</span>
        </button>
      ))}
    </>
  );
};

export default AmenityFilterChips;
