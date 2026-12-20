import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingSource } from '../../../data/listingSourceApi';
import type { UseListingFeedsReturn } from '../../hooks/useListingFeeds';
import ListingFeedRow from '../feedRow/ListingFeedRow';
import FeedListSkeleton from './FeedListSkeleton';

interface Props {
  feeds: UseListingFeedsReturn;
  onAdd: () => void;
  onEdit: (source: ListingSource) => void;
  onDelete: (id: string) => void;
  onClearImports: (source: ListingSource) => void;
}

/** The owner's feeds: placeholders while loading, a first-feed prompt when empty, else a card each. */
const FeedList: React.FC<Props> = ({ feeds, onAdd, onEdit, onDelete, onClearImports }) => {
  const { t } = useTranslation('listingFeeds');

  if (feeds.loading) return <FeedListSkeleton />;

  if (feeds.sources.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 px-4 py-12 text-center">
        <p className="mb-4 text-gray-600">{t('empty')}</p>
        <button
          type="button"
          onClick={onAdd}
          className="min-h-11 rounded-xl bg-primary px-4 py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          {t('addFirstFeed')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {feeds.sources.map((source) => (
        <ListingFeedRow
          key={source.id}
          source={source}
          selected={feeds.selectedIds.has(source.id)}
          isRunning={feeds.runningIds.has(source.id)}
          isPreviewing={feeds.previewingIds.has(source.id)}
          previewFetch={feeds.fetchingPreviews.get(source.id)}
          isDeleting={feeds.deletingIds.has(source.id)}
          isToggling={feeds.togglingIds.has(source.id)}
          isClearing={feeds.clearingIds.has(source.id)}
          lastRun={feeds.lastRun[source.id]}
          onSelect={() => feeds.toggleSelected(source.id)}
          onEdit={() => onEdit(source)}
          onDelete={() => onDelete(source.id)}
          onRun={(plan) => feeds.previewFeed(source.id, plan)}
          onStopFetch={() => feeds.stopPreviewFeed(source.id)}
          onResumeImport={() => feeds.resumeImport(source.id)}
          onToggleEnabled={() => void feeds.toggleEnabled(source)}
          onClearImports={() => onClearImports(source)}
        />
      ))}
    </div>
  );
};

export default FeedList;
