import React from 'react';
import { cn } from '@/src/shared/utils/cn';

export interface ChipOption<V extends string | number> {
  value: V;
  label: string;
  /** Optional leading swatch (e.g. availability colour) — never the only cue. */
  swatchClass?: string;
}

interface ChipGroupProps<V extends string | number> {
  label: string;
  options: ChipOption<V>[];
  selected: readonly V[];
  onToggle: (value: V) => void;
}

/** A labelled group of toggle chips (aria-pressed), 44px touch targets. */
export function ChipGroup<V extends string | number>({ label, options, selected, onToggle }: ChipGroupProps<V>) {
  if (options.length === 0) return null;
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <button
              key={String(o.value)}
              type="button"
              onClick={() => onToggle(o.value)}
              aria-pressed={on}
              className={cn(
                'relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-transform active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none sm:min-h-[36px]',
                on
                  ? 'thumb-glass-tint'
                  : 'thumb-glass thumb-glass--flat text-slate-800 hover:text-primary'
              )}
            >
              {o.swatchClass && <span className={cn('h-2.5 w-2.5 rounded-full', o.swatchClass)} aria-hidden="true" />}
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
