import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/constants';
import { pageWindow } from '../../domain/paging';

interface PortfolioPagerProps {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}

const BUTTON = 'flex h-11 min-w-11 items-center justify-center gap-1 rounded-xl border px-3 text-sm font-medium tabular-nums transition-colors';
const PLAIN = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white';

/** Page numbers where they fit; on a phone, a list of pages between the two arrows, so page 40 is two taps away. */
const PortfolioPager: React.FC<PortfolioPagerProps> = ({ page, totalPages, onPage }) => {
  const { t } = useTranslation('property');
  if (totalPages <= 1) return null;
  const pageOf = (n: number) => t('property:portfolio.pageOf', { page: n, total: totalPages, defaultValue: 'Page {{page}} of {{total}}' });
  const previous = t('property:portfolio.previousPage', 'Previous');
  const next = t('property:portfolio.nextPage', 'Next');

  return (
    <nav aria-label={t('property:portfolio.pagination', 'Listing pages')} className="mt-8 flex items-center justify-center gap-2">
      <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label={previous} className={`${BUTTON} ${PLAIN}`}>
        <ChevronLeftIcon className="h-5 w-5 flex-shrink-0" />
        <span className="hidden md:inline">{previous}</span>
      </button>

      <select
        value={page}
        onChange={(e) => onPage(Number(e.target.value))}
        aria-label={t('property:portfolio.pagination', 'Listing pages')}
        className="select-chevron h-11 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-base font-medium text-gray-800 focus:border-primary focus:ring-2 focus:ring-primary/30 sm:hidden"
      >
        {Array.from({ length: totalPages }, (_, i) => <option key={i} value={i + 1}>{pageOf(i + 1)}</option>)}
      </select>

      <div className="hidden items-center gap-2 sm:flex">
        {pageWindow(page, totalPages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} aria-hidden="true" className="select-none px-1 text-gray-400">…</span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === page ? 'page' : undefined}
              aria-label={t('property:portfolio.goToPage', { page: n, defaultValue: 'Page {{page}}' })}
              className={`${BUTTON} ${n === page ? 'border-primary bg-primary text-white' : PLAIN}`}
            >
              {n}
            </button>
          ),
        )}
      </div>

      <button type="button" onClick={() => onPage(page + 1)} disabled={page >= totalPages} aria-label={next} className={`${BUTTON} ${PLAIN}`}>
        <span className="hidden md:inline">{next}</span>
        <ChevronRightIcon className="h-5 w-5 flex-shrink-0" />
      </button>
    </nav>
  );
};

export default PortfolioPager;
