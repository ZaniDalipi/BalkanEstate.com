import React from 'react';
import FilterLabel, { type FilterIcon } from './FilterLabel';

const FilterButton: React.FC<{ onClick: () => void; isActive: boolean; children: React.ReactNode }> = ({ onClick, isActive, children }) => (
  <button
    onClick={onClick}
    className={`px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 flex-grow text-center ${
      isActive
        ? 'bg-primary text-white shadow'
        : 'bg-neutral-200/70 text-neutral-700 hover:bg-neutral-300/70'
    }`}
  >
    {children}
  </button>
);

/** One of a few values, as a row of pills; the chosen pill clicked again clears the filter. */
const FilterButtonGroup = <T extends string | number | null>({
  label, icon, options, selectedValue, onChange,
}: {
  label: string;
  icon?: FilterIcon;
  options: { value: T; label: string }[];
  selectedValue: T;
  onChange: (value: T) => void;
}) => (
  <div>
    <FilterLabel icon={icon}>{label}</FilterLabel>
    <div className="flex items-center space-x-1 bg-neutral-100 p-1 rounded-full border border-neutral-200">
      {options.map(({ value, label: optionLabel }) => (
        <FilterButton
          key={optionLabel}
          onClick={() => onChange(selectedValue === value ? null as T : value)}
          isActive={selectedValue === value}
        >
          {optionLabel}
        </FilterButton>
      ))}
    </div>
  </div>
);

export default FilterButtonGroup;
