import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LabelledOption } from '../../../../domain/filterOptions';
import FilterLabel, { type FilterIcon } from './FilterLabel';
import { FILTER_INPUT } from './filterInput';

/** A labelled drop-down over one of the option tables. */
const SelectFilter: React.FC<{
  label: string;
  icon: FilterIcon;
  value: string;
  options: readonly LabelledOption[];
  onChange: (value: string) => void;
}> = ({ label, icon, value, options, onChange }) => {
  const { t } = useTranslation(['search', 'common']);
  return (
    <div>
      <FilterLabel icon={icon}>{label}</FilterLabel>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FILTER_INPUT}>
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.literal ? o.label : o.fallback ? t(o.label, o.fallback) : t(o.label)}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SelectFilter;
