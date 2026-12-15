import React from 'react';
import { useTranslation } from 'react-i18next';

interface FilterSelectProps<V extends string | number> {
  label: string;
  /** The chosen value, or null for any. */
  value: V | null;
  options: readonly { value: V; label: string }[];
  onChange: (value: V | null) => void;
}

/** A labelled dropdown whose first choice is "Any" (no filter). */
function FilterSelect<V extends string | number>({ label, value, options, onChange }: FilterSelectProps<V>) {
  const { t } = useTranslation('search');
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-neutral-600">{label}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)?.value ?? null)}
        className="block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      >
        <option value="">{t('options.any', 'Any')}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

export default FilterSelect;
