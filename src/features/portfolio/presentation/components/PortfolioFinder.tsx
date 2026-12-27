import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdjustmentsHorizontalIcon } from '@/constants';
import { countFilters, type FilterOptions, type PortfolioFilters } from '../../domain/portfolioFilters';
import PortfolioFilterPanel from './PortfolioFilterPanel';
import PortfolioSearchBox from './PortfolioSearchBox';

interface PortfolioFinderProps {
  search: { text: string; type: (text: string) => void; submit: (text?: string) => void };
  filters: PortfolioFilters;
  options: FilterOptions;
  total: number;
  onFilter: (change: Partial<PortfolioFilters>) => void;
  /** The visitor is done choosing: on to the listings. */
  onDone: () => void;
}

/** The search box, and the filters behind a button that says how many are set. */
const PortfolioFinder: React.FC<PortfolioFinderProps> = ({ search, filters, options, total, onFilter, onDone }) => {
  const { t } = useTranslation(['property', 'search']);
  const [open, setOpen] = useState(false);
  const panel = useId();
  const count = countFilters(filters);
  const label = t('search:filters.filters', 'Filters');

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1"><PortfolioSearchBox text={search.text} onType={search.type} onSubmit={search.submit} /></div>
        <button
          type="button"
          aria-label={count > 0 ? `${label} (${count})` : label}
          aria-expanded={open}
          aria-controls={open ? panel : undefined}
          onClick={() => setOpen(!open)}
          className={`flex h-12 flex-shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors sm:px-5 ${open || count > 0 ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`}
        >
          <AdjustmentsHorizontalIcon className="h-5 w-5" />
          <span className="hidden sm:inline">{label}</span>
          {count > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-white">{count}</span>}
        </button>
      </div>
      {open && (
        <PortfolioFilterPanel id={panel} filters={filters} options={options} total={total} onChange={onFilter}
          onDone={() => { setOpen(false); onDone(); }} />
      )}
    </div>
  );
};

export default PortfolioFinder;
