import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export const RENTAL_SELECT = 'glass-select block w-full text-xs px-2 py-1.5';
export const RENTAL_INPUT = 'glass-input block w-full text-xs px-2 py-1.5';

const LABEL = {
  compact: 'block text-[11px] font-medium text-gray-400 mb-0.5 uppercase tracking-wide flex items-center gap-1',
  full: 'flex items-center gap-1.5 text-xs font-medium text-gray-400 mb-1',
};
const ICON = { compact: 'w-4 h-4 flex-shrink-0', full: 'w-5 h-5 flex-shrink-0' };

interface Props { icon: SoftIconName; label: string; variant: 'compact' | 'full'; children: React.ReactNode }

/** A labelled filter field with its icon, sized for the desktop panel or the phone sheet. */
const RentalFilterField: React.FC<Props> = ({ icon, label, variant, children }) => (
  <div>
    <label className={LABEL[variant]}><SoftIcon name={icon} className={ICON[variant]} />{label}</label>
    {children}
  </div>
);

export default RentalFilterField;
