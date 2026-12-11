import React from 'react';
import { SEGMENT_OFF, SEGMENT_ON, SEGMENT_OPTION, SEGMENT_TRACK } from '../glassStyles';

export interface ChipOption<T extends string | number> {
  value: T;
  label: string;
}

interface ChipGroupProps<T extends string | number> {
  label: string;
  options: ReadonlyArray<ChipOption<T>>;
  selected: T | null;
  onSelect: (value: T) => void;
  /** Grid columns, e.g. 'grid-cols-4 @md:grid-cols-8'. Without it the chips wrap. */
  columns?: string;
}

/** Quick selections on a glass segmented track. Selection is shown by a raised chip and by aria-pressed. */
function ChipGroup<T extends string | number>({ label, options, selected, onSelect, columns }: ChipGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className={`${SEGMENT_TRACK} ${columns ? `grid gap-1 ${columns}` : 'flex flex-wrap gap-1'}`}>
      {options.map((o) => {
        const active = o.value === selected;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(o.value)}
            className={`${SEGMENT_OPTION} ${columns ? '' : 'px-3'} ${active ? SEGMENT_ON : SEGMENT_OFF}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export default ChipGroup;
