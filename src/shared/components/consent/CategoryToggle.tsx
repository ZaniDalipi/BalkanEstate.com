import React from 'react';
import { toggleClasses } from './toggleClasses';

interface CategoryToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** One optional cookie category: its name and a switch (a hidden checkbox). */
export const CategoryToggle: React.FC<CategoryToggleProps> = ({ label, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3 py-2">
    <span className="text-xs font-medium text-gray-900">
      {label}
    </span>
    <label className="relative inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <div className={toggleClasses}></div>
    </label>
  </div>
);
