import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

interface FeatureTileProps {
  label: string;
  icon?: SoftIconName;
  selected: boolean;
  onToggle: () => void;
}

/** A must-have as a tile: icon above its name, outlined in blue while chosen. */
const FeatureTile: React.FC<FeatureTileProps> = ({ label, icon, selected, onToggle }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onToggle}
    className={`flex min-h-[4.5rem] flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center text-xs font-semibold leading-tight transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
      selected
        ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary'
        : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50'
    }`}
  >
    {icon && <SoftIcon name={icon} className="h-6 w-6" />}
    {label}
  </button>
);

export default FeatureTile;
