import React from 'react';

interface FilterCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** One yes/no filter: a 44px-tall row, the whole of it tappable. */
const FilterCheckbox: React.FC<FilterCheckboxProps> = ({ label, checked, onChange }) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-1 text-sm text-neutral-800 hover:bg-neutral-50">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="h-5 w-5 flex-shrink-0 rounded border-neutral-300 text-primary focus:ring-2 focus:ring-primary/30"
    />
    {label}
  </label>
);

export default FilterCheckbox;
