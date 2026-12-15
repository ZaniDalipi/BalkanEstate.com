import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SoftIconName } from '@/src/shared/illustrations';
import FilterLabel from './FilterLabel';

const CHOICES: { value: boolean | null; key: string; active: string }[] = [
  { value: false, key: 'search:options.no', active: 'bg-red-500 text-white' },
  { value: null, key: 'search:options.any', active: 'bg-neutral-400 text-white' },
  { value: true, key: 'search:options.yes', active: 'bg-green-500 text-white' },
];

/** A yes / any / no feature filter. */
const ToggleSwitch: React.FC<{
  label: string;
  icon?: SoftIconName;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}> = ({ label, icon, value, onChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div className="flex items-center justify-between" role="group" aria-label={label}>
      <FilterLabel icon={icon} className="">{label}</FilterLabel>
      <div className="flex items-center gap-1">
        {CHOICES.map(choice => (
          <button
            key={String(choice.value)}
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
};

export default ToggleSwitch;
