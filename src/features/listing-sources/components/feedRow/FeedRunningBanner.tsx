import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedRowState } from '../../utils/feedRowState';

interface Props {
  live: FeedRowState['live'];
  onOpen: () => void;
}

/** "Importing 12 of 48…" while an import runs; opens the progress window. */
const FeedRunningBanner: React.FC<Props> = ({ live, onOpen }) => {
  const { t } = useTranslation('listingFeeds');
  const label = live.total > 0
    ? t('rowSyncingProgress', { processed: live.processed, total: live.total, pct: live.pct, imported: live.imported })
    : t('rowSyncingDiscovering');

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group mt-2 flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-left transition-colors hover:bg-blue-100"
    >
      <span className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="relative flex h-2 w-2 flex-shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500" />
        </span>
        <span className="min-w-0 break-words text-xs font-medium text-blue-900">{label}</span>
      </span>
      <span className="whitespace-nowrap text-xs font-semibold text-blue-700 group-hover:underline">
        {t('viewDetails')} →
      </span>
    </button>
  );
};

export default FeedRunningBanner;
