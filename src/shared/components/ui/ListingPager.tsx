import React from 'react';
import { useTranslation } from 'react-i18next';
import { pageWindow } from '@/src/shared/utils/pageWindow';

interface ListingPagerProps {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}

const BUTTON = 'min-w-11 h-11 px-3 rounded-xl border text-sm font-medium transition-colors';
const PLAIN = 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50';
/** On a phone the two steps share the first row and the numbers go below, so Next is never pushed onto a line of its own. */
const STEP = `${BUTTON} ${PLAIN} flex-1 sm:flex-none disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white`;

/** Previous, page numbers and next, under a list of listings. Nothing for a single page. */
const ListingPager: React.FC<ListingPagerProps> = ({ page, pages, onPage }) => {
  const { t } = useTranslation('agents');
  if (pages <= 1) return null;

  return (
    <nav
      className="flex flex-wrap justify-center items-center gap-2 mt-8"
      aria-label={t('profilePage.listingsTab.pagination', { defaultValue: 'Listing pages' })}
    >
      <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className={STEP}>
        {t('profilePage.listingsTab.previousPage', { defaultValue: 'Previous' })}
      </button>

      <div className="order-last sm:order-none w-full sm:w-auto flex flex-wrap justify-center items-center gap-2">
        {pageWindow(page, pages).map((number, i) => (
          number === null ? (
            <span key={`gap-${i}`} className="px-1 text-gray-400 select-none" aria-hidden="true">…</span>
          ) : (
            <button
              key={number}
              type="button"
              onClick={() => onPage(number)}
              aria-current={number === page ? 'page' : undefined}
              aria-label={t('profilePage.listingsTab.goToPage', { page: number, defaultValue: 'Page {{page}}' })}
              className={`${BUTTON} ${number === page ? 'border-blue-600 bg-blue-600 text-white' : PLAIN}`}
            >
              {number}
            </button>
          )
        ))}
      </div>

      <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} className={STEP}>
        {t('profilePage.listingsTab.nextPage', { defaultValue: 'Next' })}
      </button>
    </nav>
  );
};

export default ListingPager;
