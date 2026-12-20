import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import FeedSpinner from '../feedRow/FeedSpinner';

interface Props {
  selectedCount: number;
  isAllSelected: boolean;
  isSomeSelected: boolean;
  bulkDeleting: boolean;
  onToggleAll: () => void;
  onClear: () => void;
  onDelete: () => void;
}

const BTN = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm disabled:opacity-50 pointer-fine:min-h-9';

/** "Select all" and, once feeds are picked, cancel / delete them together. */
const FeedsBulkBar: React.FC<Props> = ({
  selectedCount, isAllSelected, isSomeSelected, bulkDeleting, onToggleAll, onClear, onDelete,
}) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const picked = selectedCount > 0;

  // A checkbox's indeterminate state can only be set from script.
  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = isSomeSelected;
  }, [isSomeSelected]);

  return (
    <div
      className={`mb-3 flex flex-col gap-2 rounded-xl border px-3 py-1.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-4 ${
        picked ? 'border-primary/30 bg-primary/5' : 'border-gray-200 bg-gray-50'
      }`}
    >
      <label className="flex min-h-11 cursor-pointer select-none items-center gap-2">
        <input
          ref={selectAllRef}
          type="checkbox"
          checked={isAllSelected}
          onChange={onToggleAll}
          className="h-4 w-4 flex-shrink-0 rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/30"
          aria-label={t('listingFeeds:selectAll')}
        />
        <span className="text-sm text-gray-700">
          {picked ? t('listingFeeds:selectedCount', { count: selectedCount }) : t('listingFeeds:selectAll')}
        </span>
      </label>

      {picked && (
        <div className="grid grid-cols-2 gap-2 pb-1.5 sm:flex sm:pb-0">
          <button
            type="button"
            onClick={onClear}
            disabled={bulkDeleting}
            className={`${BTN} border border-gray-200 bg-white hover:bg-gray-50`}
          >
            {t('common:cancel')}
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={bulkDeleting}
            className={`${BTN} bg-red-600 text-white hover:bg-red-700`}
          >
            {bulkDeleting && <FeedSpinner />}
            <span className="truncate">{t('listingFeeds:deleteSelected', { count: selectedCount })}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default FeedsBulkBar;
