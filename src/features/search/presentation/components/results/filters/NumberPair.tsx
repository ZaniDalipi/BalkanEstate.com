import React from 'react';
import FilterLabel, { type FilterIcon } from './FilterLabel';
import { FILTER_INPUT } from './filterInput';

interface NumberField {
  placeholder: string;
  /** What the field shows: the number, or '' for none. */
  value: number | '';
  onChange: (value: number | null) => void;
}

const toInt = (raw: string): number | null => (raw ? parseInt(raw) : null);

/** A min–max pair of whole numbers (year built, floor). */
const NumberPair: React.FC<{ label: string; icon: FilterIcon; min: NumberField; max: NumberField }> = ({ label, icon, min, max }) => (
  <div>
    <FilterLabel icon={icon}>{label}</FilterLabel>
    <div className="flex items-center gap-2">
      <input type="number" placeholder={min.placeholder} value={min.value} onChange={(e) => min.onChange(toInt(e.target.value))} className={FILTER_INPUT} />
      <span className="text-neutral-400">-</span>
      <input type="number" placeholder={max.placeholder} value={max.value} onChange={(e) => max.onChange(toInt(e.target.value))} className={FILTER_INPUT} />
    </div>
  </div>
);

export default NumberPair;
