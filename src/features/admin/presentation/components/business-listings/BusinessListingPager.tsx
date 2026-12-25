import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeftIcon, ChevronRightIcon } from '@/src/shared/icons';

interface Props {
  page: number;
  totalPages: number;
  setPage: (next: (p: number) => number) => void;
}

/** "Page n of m" with the previous and next buttons, which stop at the ends. */
const BusinessListingPager: React.FC<Props> = ({ page, totalPages, setPage }) => {
  const { t } = useTranslation(['admin', 'businessDirectory']);
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-neutral-500">
        {t('admin:ui.businessListingManager.page', 'Page')} {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeftIcon className="w-4 h-4" />
        </button>
        <button
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages}
          className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default BusinessListingPager;
