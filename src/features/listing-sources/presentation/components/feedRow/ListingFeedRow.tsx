import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FetchPlan, IngestStats, ListingSource } from '../../../data/listingSourceApi';
import { type FetchingPreview, useSyncSession } from '../../context/ListingIngestProgressContext';
import { resumeOffers } from '../../../domain/resumeOffers';
import { DEFAULT_FETCH_PLAN } from '../../../domain/fetchBatch';
import { feedRowState } from '../../../domain/feedRowState';
import ListingIngestProgressModal from '../ListingIngestProgressModal';
import FetchBatchPicker from '../FetchBatchPicker';
import ResumeBanner from '../ResumeBanner';
import FeedRowSummary from './FeedRowSummary';
import FeedRowStatus from './FeedRowStatus';
import FeedRowActions from './FeedRowActions';

interface Props {
  source: ListingSource;
  selected: boolean;
  isRunning: boolean;
  isPreviewing?: boolean;
  /** Counts of the running fetch, shown while it runs. */
  previewFetch?: FetchingPreview;
  isDeleting: boolean;
  isToggling: boolean;
  isClearing: boolean;
  lastRun?: IngestStats;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** Fetch the feed for review: all of it, or the batch picked on the row. */
  onRun: (plan: FetchPlan) => void;
  /** Stop the fetch that is running (what it read is kept, to continue). */
  onStopFetch: () => void;
  /** Continue an import that was cut off. */
  onResumeImport: () => void;
  onToggleEnabled: () => void;
  onClearImports: () => void;
}

/**
 * One feed in "My listing feeds". The card is a size container, so its
 * layout follows the card's own width (the account page's column), not the
 * screen's: see FeedRowActions.
 */
const ListingFeedRow: React.FC<Props> = (props) => {
  const { source, selected, isRunning, isPreviewing = false, previewFetch, lastRun } = props;
  const { t } = useTranslation('listingFeeds');
  const session = useSyncSession(source.id);
  const [modalOpen, setModalOpen] = useState(false);
  const [plan, setPlan] = useState<FetchPlan>(DEFAULT_FETCH_PLAN);
  const state = feedRowState(
    { isRunning, isPreviewing, isDeleting: props.isDeleting, isClearing: props.isClearing },
    source,
    session?.current
  );
  const run = () => props.onRun(plan);

  return (
    <div
      className={`@container rounded-2xl border bg-white/60 p-3 shadow-sm backdrop-blur-sm transition-all sm:p-4 ${
        selected ? 'border-primary/50 ring-2 ring-primary/20' : 'border-white/50'
      } ${state.busy ? 'pointer-events-none opacity-50' : ''}`}
    >
      <div className="flex items-start gap-1">
        <label className="-ml-2 -mt-2.5 flex h-11 w-11 flex-shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            checked={selected}
            onChange={props.onSelect}
            aria-label={t('selectFeed', { name: source.name })}
            className="h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-2 focus:ring-primary/30"
          />
        </label>

        <div className="flex min-w-0 flex-1 flex-col gap-3 @3xl:flex-row @3xl:items-start @3xl:justify-between">
          <div className="min-w-0 flex-1">
            <FeedRowSummary source={source} />
            <FetchBatchPicker plan={plan} onChange={setPlan} disabled={state.locked} />
            <ResumeBanner
              offers={resumeOffers(source.resume, state.locked)}
              onContinueFetch={(resumePlan) => { setPlan(resumePlan); props.onRun(resumePlan); }}
              onContinueImport={props.onResumeImport}
            />
            <FeedRowStatus
              source={source}
              state={state}
              isRunning={isRunning}
              previewFetch={previewFetch}
              lastRun={lastRun}
              onOpenDetails={() => setModalOpen(true)}
              onStopFetch={props.onStopFetch}
            />
          </div>

          <FeedRowActions
            enabled={source.enabled}
            state={state}
            isRunning={isRunning}
            isToggling={props.isToggling}
            isClearing={props.isClearing}
            isDeleting={props.isDeleting}
            onRun={run}
            onToggleEnabled={props.onToggleEnabled}
            onClearImports={props.onClearImports}
            onEdit={props.onEdit}
            onDelete={props.onDelete}
          />
        </div>
      </div>

      <ListingIngestProgressModal
        source={source}
        isOpen={modalOpen}
        isRunning={isRunning}
        session={session}
        finalStats={lastRun}
        onClose={() => setModalOpen(false)}
        onMinimize={() => setModalOpen(false)}
        onRetry={run}
      />
    </div>
  );
};

export default ListingFeedRow;
