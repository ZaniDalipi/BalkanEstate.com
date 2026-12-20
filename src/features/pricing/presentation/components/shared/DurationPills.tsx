import React from 'react';

interface Props<D extends number> {
  options: { value: D; label: string }[];
  selected: D;
  onSelect: (value: D) => void;
}

/** The pill row choosing how long a promotion runs. */
function DurationPills<D extends number>({ options, selected, onSelect }: Props<D>) {
  return (
    <div className="flex justify-center mb-8">
      <div className="bg-gray-100 p-1 rounded-full inline-flex">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onSelect(option.value)}
            className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
              selected === option.value
                ? 'bg-white text-gray-900 shadow-md'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default DurationPills;
