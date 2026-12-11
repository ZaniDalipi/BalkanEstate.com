import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { VIEW_TYPE_CHIPS } from '../../../domain/villaFilterOptions';
import type { VillaFilterControls } from '../../hooks/filters/useVillaFilterControls';
import { CHIP_ACTIVE, CHIP_BASE, CHIP_INACTIVE } from './filterStyles';

/** Setting chips (mountain, sea, lake/forest, city); a second tap goes back to any. */
const ViewTypeChips: React.FC<{ c: VillaFilterControls; size?: string }> = ({ c, size = '' }) => {
  const { t } = useTranslation(['villas']);
  return (
    <>
      {VIEW_TYPE_CHIPS.map(chip => (
        <button
          key={chip.value}
          type="button"
          onClick={() => c.pickViewType(chip.value)}
          className={`${CHIP_BASE}${size} ${c.activeViewType === chip.value ? CHIP_ACTIVE : CHIP_INACTIVE}`}
        >
          <SoftIcon name={chip.icon} className="w-4 h-4" />
          <span>{t(`villas:${chip.labelKey}`, chip.defaultLabel)}</span>
        </button>
      ))}
    </>
  );
};

export default ViewTypeChips;
