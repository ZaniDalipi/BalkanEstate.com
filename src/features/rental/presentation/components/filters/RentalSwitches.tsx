import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { RENTAL_SWITCHES } from '../../../domain/rentalFilterOptions';
import type { RentalFilterFields } from '../../hooks/useRentalFilterFields';

const STYLE = {
  compact: {
    label: 'flex items-center gap-1 text-[11px] text-gray-400 cursor-pointer whitespace-nowrap',
    box: 'rounded text-blue-500 focus:ring-blue-500/30 w-3 h-3 bg-gray-100/60 border-gray-300',
    icon: 'w-3.5 h-3.5',
  },
  full: {
    label: 'flex items-center gap-1.5 text-xs text-gray-400 cursor-pointer',
    box: 'rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300',
    icon: 'w-4 h-4',
  },
};

/** Pets, balcony, terrace, basement, air conditioning, elevator. */
const RentalSwitches: React.FC<{ f: RentalFilterFields; variant: 'compact' | 'full' }> = ({ f, variant }) => {
  const { t } = useTranslation(['rental']);
  const s = STYLE[variant];
  return (
    <>
      {RENTAL_SWITCHES.map(({ key, labelKey, compactLabelKey, defaultValue, icon }) => (
        <label key={key} className={s.label}>
          <input type="checkbox" checked={f.isOn(key)} onChange={(e) => f.setSwitch(key, e.target.checked)} className={s.box} />
          <SoftIcon name={icon} className={s.icon} />
          {t(variant === 'compact' ? compactLabelKey : labelKey, { defaultValue })}
        </label>
      ))}
    </>
  );
};

export default RentalSwitches;
