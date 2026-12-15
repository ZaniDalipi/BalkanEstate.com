import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { checkPriceRange, parsePriceInput } from './quickFilterSummary';

interface PriceQuickPanelProps {
  minPrice: number | null;
  maxPrice: number | null;
  /** Run the search with this range and close the panel. */
  onApply: (minPrice: number | null, maxPrice: number | null) => void;
}

const show = (value: number | null): string => (value ? value.toLocaleString('de-DE') : '');

const inputClass =
  'block w-full min-h-11 rounded-xl border border-neutral-300 bg-white pl-7 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';

/**
 * Min and max price. Typing only edits the draft; Apply (or Enter) runs the
 * search once, rather than once per keystroke.
 */
const PriceQuickPanel: React.FC<PriceQuickPanelProps> = ({ minPrice, maxPrice, onApply }) => {
  const { t } = useTranslation('search');
  const [min, setMin] = useState(show(minPrice));
  const [max, setMax] = useState(show(maxPrice));
  const [error, setError] = useState<string | null>(null);

  const field = (value: string, onChange: (v: string) => void, label: string) => (
    <label className="relative flex-1">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-400">€</span>
      <input
        inputMode="numeric"
        value={value}
        placeholder={label}
        aria-invalid={error !== null}
        onChange={(e) => { setError(null); onChange(show(parsePriceInput(e.target.value))); }}
        className={inputClass}
      />
    </label>
  );

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const range = { min: parsePriceInput(min), max: parsePriceInput(max) };
    if (checkPriceRange(range.min, range.max).ok === false) {
      setError(t('mapQuickFilters.minAboveMax', 'The minimum price is above the maximum.'));
      return;
    }
    onApply(range.min, range.max);
  };

  return (
    <form onSubmit={apply} noValidate className="space-y-3">
      <p className="text-sm font-semibold text-neutral-800">{t('filters.priceRange', 'Price Range')}</p>
      <div className="flex items-center gap-2">
        {field(min, setMin, t('filters.minPrice', 'Min Price'))}
        <span aria-hidden="true" className="text-neutral-400">–</span>
        {field(max, setMax, t('filters.maxPrice', 'Max Price'))}
      </div>
      {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onApply(null, null)}
          className="min-h-11 flex-1 rounded-full border border-neutral-200 bg-white text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
        >
          {t('mapQuickFilters.clear', 'Clear')}
        </button>
        <button type="submit" className="min-h-11 flex-1 rounded-full bg-primary text-sm font-semibold text-white hover:bg-primary-dark">
          {t('mapQuickFilters.apply', 'Apply')}
        </button>
      </div>
    </form>
  );
};

export default PriceQuickPanel;
