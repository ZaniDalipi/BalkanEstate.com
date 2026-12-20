import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { checkRange, parseWholeNumber } from '../../../../domain/quickFilters/quickFilterSummary';

interface RangeFieldsProps {
  title: string;
  min: number | null;
  max: number | null;
  /** Runs the search with the range: on leaving a field or pressing Enter, not per keystroke. */
  onApply: (min: number | null, max: number | null) => void;
  /** How a value reads in its box (years stay as typed, areas get separators). */
  format?: (value: number) => string;
  /** A unit shown inside each box, e.g. m². */
  unit?: string;
}

const text = (value: number | null, format: (v: number) => string) => (value ? format(value) : '');

/** A min–max pair of number boxes that explains a reversed range beside them. */
const RangeFields: React.FC<RangeFieldsProps> = ({ title, min, max, onApply, format = String, unit }) => {
  const { t } = useTranslation('search');
  const [draft, setDraft] = useState({ min: text(min, format), max: text(max, format) });
  const [error, setError] = useState<string | null>(null);

  // Reset all, or another page control, changes the range from outside.
  useEffect(() => setDraft({ min: text(min, format), max: text(max, format) }), [min, max, format]);

  const commit = () => {
    const next = { min: parseWholeNumber(draft.min), max: parseWholeNumber(draft.max) };
    if (checkRange(next.min, next.max).ok === false) {
      setError(t('mapQuickFilters.rangeReversed', 'The minimum is above the maximum.'));
      return;
    }
    setError(null);
    if (next.min !== min || next.max !== max) onApply(next.min, next.max);
  };

  const box = (side: 'min' | 'max', placeholder: string) => (
    <label className="relative flex-1">
      <span className="sr-only">{`${title}: ${placeholder}`}</span>
      <input
        inputMode="numeric"
        value={draft[side]}
        placeholder={placeholder}
        aria-invalid={error !== null}
        onChange={(e) => setDraft((d) => ({ ...d, [side]: e.target.value.replace(/[^\d.\s]/g, '') }))}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }}
        className="block min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 pr-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      />
      {unit && <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400">{unit}</span>}
    </label>
  );

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-neutral-800">{title}</legend>
      <div className="flex items-center gap-2">
        {box('min', t('filters.min', 'Min'))}
        <span aria-hidden="true" className="text-neutral-400">–</span>
        {box('max', t('filters.max', 'Max'))}
      </div>
      {error && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </fieldset>
  );
};

export default RangeFields;
