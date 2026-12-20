import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingSource } from '../../data/listingSourceApi';
import { useListingFeeds } from '../hooks/useListingFeeds';
import { useListingTermsStatus } from '../hooks/useListingTermsStatus';
import AddFeedWizard from './AddFeedWizard';
import ListingFeedForm from './ListingFeedForm';
import ListingSourcesAlphaTerms from './ListingSourcesAlphaTerms';
import ImportReviewBanner from './review/ImportReviewBanner';
import FeedsHeader from './feedList/FeedsHeader';
import FeedsBulkBar from './feedList/FeedsBulkBar';
import FeedList from './feedList/FeedList';
import FeedListSkeleton from './feedList/FeedListSkeleton';

type View = { kind: 'list' } | { kind: 'add' } | { kind: 'edit'; source: ListingSource };

/** "My listing feeds" in the account page: terms gate, then the list, add and edit views. */
const MyListingFeeds: React.FC = () => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const [view, setView] = useState<View>({ kind: 'list' });
  const terms = useListingTermsStatus();
  const feeds = useListingFeeds();
  const toList = () => setView({ kind: 'list' });

  const handleSaved = (source: ListingSource) => {
    feeds.upsertFeed(source);
    toList();
  };
  const handleDelete = (id: string) => {
    if (confirm(t('listingFeeds:confirmDelete'))) void feeds.deleteFeed(id);
  };
  const handleClearImports = (source: ListingSource) => {
    if (confirm(t('listingFeeds:confirmClearImports', { count: source.listingsImported }))) void feeds.clearImports(source.id);
  };
  const handleBulkDelete = () => {
    if (confirm(t('listingFeeds:confirmBulkDelete', { count: feeds.selectedIds.size }))) void feeds.bulkDeleteSelected();
  };

  if (terms.loading) return <FeedListSkeleton />;
  if (!terms.status?.accepted) return <ListingSourcesAlphaTerms onAccepted={terms.markAccepted} />;
  if (view.kind === 'add') return <AddFeedWizard onCancel={toList} onSaved={handleSaved} />;
  if (view.kind === 'edit') return <ListingFeedForm initial={view.source} onCancel={toList} onSaved={handleSaved} />;

  return (
    <div className="min-w-0">
      {/* The review modal lives at the app root (ListingIngestDock), so it stays open across navigation. */}
      <FeedsHeader acceptedAt={terms.status.acceptedAt} onAdd={() => setView({ kind: 'add' })} />
      <ImportReviewBanner />

      {feeds.error && (
        <div role="alert" className="mb-4 flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span className="min-w-0 break-words">{feeds.error}</span>
          <button
            type="button"
            onClick={feeds.clearError}
            aria-label={t('common:close')}
            className="-m-2 flex h-11 w-11 flex-shrink-0 items-center justify-center text-lg font-bold leading-none text-red-400 hover:text-red-600"
          >×</button>
        </div>
      )}

      {!feeds.loading && feeds.sources.length > 0 && (
        <FeedsBulkBar
          selectedCount={feeds.selectedIds.size}
          isAllSelected={feeds.isAllSelected}
          isSomeSelected={feeds.isSomeSelected}
          bulkDeleting={feeds.bulkDeleting}
          onToggleAll={() => (feeds.isAllSelected ? feeds.clearSelection() : feeds.selectAll())}
          onClear={feeds.clearSelection}
          onDelete={handleBulkDelete}
        />
      )}

      <FeedList
        feeds={feeds}
        onAdd={() => setView({ kind: 'add' })}
        onEdit={(source) => setView({ kind: 'edit', source })}
        onDelete={handleDelete}
        onClearImports={handleClearImports}
      />
    </div>
  );
};

export default MyListingFeeds;
