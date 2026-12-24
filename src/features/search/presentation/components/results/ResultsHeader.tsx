import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { RELEVANCE_OPTION, SORT_OPTIONS } from '../../../domain/filterOptions';

/** The results list's own inputs (rounder and shadowed unlike the filter form's). */
const RESULTS_INPUT = 'block w-full text-xs bg-white border border-neutral-300 rounded-lg text-neutral-900 shadow-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-colors';

/**
 * One line under the results count, for when the list is answering a looser
 * question than the one that was asked — the typed text matched nothing and
 * the map view is answering. An empty area is announced by `OutOfAreaBanner`
 * instead. Silent when the results are an honest answer to the search.
 */
const SearchScopeNote: React.FC<{ query: string; isTextRelaxed?: boolean }> = ({ query, isTextRelaxed }) => {
  const { t } = useTranslation(['search']);
  if (!isTextRelaxed) return null;
  return (
    <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
      {t('search:showingInArea', {
        query,
        defaultValue: 'Nothing matches “{{query}}” — showing what is available in this area',
      })}
    </p>
  );
};

/**
 * The sticky bar over the results: how many, why (when relaxed), and the sort.
 * Relevance is offered only while text is typed. The desktop sort has an
 * accessible name and short-landscape sizes; the phone one has neither.
 */
const ResultsHeader: React.FC<{
  variant: 'desktop' | 'phone';
  count: number;
  filters: Filters;
  showScopeNote: boolean;
  isTextRelaxed: boolean;
  onSortChange: (value: string) => void;
}> = ({ variant, count, filters, showScopeNote, isTextRelaxed, onSortChange }) => {
  const { t } = useTranslation(['search', 'common']);
  const desktop = variant === 'desktop';
  const options = filters.query.trim() ? [RELEVANCE_OPTION, ...SORT_OPTIONS] : SORT_OPTIONS;
  return (
    <div className={`px-4 py-2.5 ${desktop ? 'landscape:px-3 landscape:py-1 ' : ''}border-b border-neutral-200 flex items-center justify-between gap-2 sticky top-0 bg-white z-[100]`}>
      <div className="min-w-0">
        <p className="text-xs text-neutral-500 font-semibold whitespace-nowrap">{t('search:resultsFound', { count })}</p>
        {showScopeNote && <SearchScopeNote query={filters.query} isTextRelaxed={isTextRelaxed} />}
      </div>
      <div className="relative z-[101]">
        <select
          id="sortBy"
          name="sortBy"
          value={filters.sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label={desktop ? t('search:filters.sortBy', 'Sort properties by') : undefined}
          className={`${RESULTS_INPUT} max-w-[9.5rem] truncate appearance-none pr-8 text-xs ${desktop ? 'landscape:text-sm !py-1.5 landscape:!py-0.5' : '!py-1.5'}`}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.fallback ? t(o.label, o.fallback) : t(o.label)}</option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-neutral-500">
          <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
        </div>
      </div>
    </div>
  );
};

export default ResultsHeader;
