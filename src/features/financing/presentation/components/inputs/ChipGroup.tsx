import React from 'react';

export interface ChipOption<T extends string | number> {
  value: T;
  label: string;
}

interface ChipGroupProps<T extends string | number> {
  label: string;
  options: ReadonlyArray<ChipOption<T>>;
  selected: T | null;
  onSelect: (value: T) => void;
}

/** Quick selections. Selection is shown by colour and by aria-pressed. */
function ChipGroup<T extends string | number>({ label, options, selected, onSelect }: ChipGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.value === selected;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(o.value)}
            className={`min-h-[44px] min-w-[44px] rounded-full px-3 text-sm font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              active ? 'bg-primary text-white shadow-sm' : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default ChipGroup;
