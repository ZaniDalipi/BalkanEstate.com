import React from 'react';
import { useTranslation } from 'react-i18next';
import { digitsToNumber, formatAmount } from '../../../../domain/filterOptions';
import FilterLabel, { type FilterIcon } from './FilterLabel';
import { FILTER_INPUT } from './filterInput';

interface Bound {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
}

/**
 * A min–max amount (price, area, price per m²). Typed as digits, shown with
 * German grouping; a unit sits before (€) or after (m², €/m²) the number.
 */
const RangeFilter: React.FC<{
  label: string;
  icon: FilterIcon;
  min: Bound;
  max: Bound;
  /** Unit before the number, e.g. "€". */
  prefix?: string;
  /** Unit after the number, e.g. "m²", with its text size class. */
  suffix?: { text: string; className: string };
  /** The input's padding for the unit. */
  padClass: string;
}> = ({ label, icon, min, max, prefix, suffix, padClass }) => {
  const { t } = useTranslation(['search', 'common']);
  const field = (bound: Bound, end: 'min' | 'max') => (
    <div className="relative w-1/2">
      {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 text-sm">{prefix}</span>}
      <input
        type="text"
        placeholder={t(`search:filters.${end}`)}
        value={formatAmount(bound.value)}
        onChange={(e) => bound.onChange(digitsToNumber(e.target.value))}
        className={`${FILTER_INPUT} ${padClass}`}
        aria-label={t(`search:filters.${end}`) + ' ' + label}
      />
      {suffix && <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 ${suffix.className}`}>{suffix.text}</span>}
    </div>
  );
  return (
    <div>
      <FilterLabel icon={icon}>{label}</FilterLabel>
      <div className="flex items-center gap-2">
        {field(min, 'min')}
        <span className="text-neutral-400">-</span>
        {field(max, 'max')}
      </div>
    </div>
  );
};

export default RangeFilter;
