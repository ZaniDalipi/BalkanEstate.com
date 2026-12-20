import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export interface AmenityToggleProps {
  label: string;
  icon?: SoftIconName;
  /** `true` must have it, `false` must not, `null` either. */
  value: boolean | null;
  onChange: (value: boolean | null) => void;
  t: (key: string) => string;
}

const CHOICES: { value: boolean | null; key: string; active: string }[] = [
  { value: false, key: 'search:options.no', active: 'bg-red-500 text-white' },
  { value: null, key: 'search:options.any', active: 'bg-neutral-400 text-white' },
  { value: true, key: 'search:options.yes', active: 'bg-green-500 text-white' },
];

/** A no / any / yes choice for one yes-or-no feature in the search filters. */
export const AmenityToggle: React.FC<AmenityToggleProps> = ({ label, icon, value, onChange, t }) => (
  <div className="flex items-center justify-between" role="group" aria-label={label}>
    <span className="flex items-center gap-1.5 text-xs font-medium text-neutral-700">
      {icon && <SoftIcon name={icon} className="w-5 h-5 flex-shrink-0" />}
      {label}
    </span>
    <div className="flex items-center gap-1">
      {CHOICES.map((choice) => (
        <button
          key={choice.key}
          type="button"
          aria-pressed={value === choice.value}
          onClick={() => onChange(choice.value)}
          className={`px-2 py-1 text-xs rounded transition-colors ${
            value === choice.value ? choice.active : 'bg-neutral-200 text-neutral-600'
          }`}
        >
          {t(choice.key)}
        </button>
      ))}
    </div>
  </div>
);

export default AmenityToggle;
