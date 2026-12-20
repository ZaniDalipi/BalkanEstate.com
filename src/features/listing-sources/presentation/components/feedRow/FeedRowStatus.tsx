import React from 'react';
import { useTranslation } from 'react-i18next';
import type { IngestStats, ListingSource } from '../../../data/listingSourceApi';
import type { FetchingPreview } from '../../context/ListingIngestProgressContext';
import type { FeedRowState } from '../../../domain/feedRowState';
import { feedErrorText } from '../../../domain/feedErrorText';
import PreviewFetchProgress from '../PreviewFetchProgress';
import FetchStopButton from '../FetchStopButton';
import FeedRunningBanner from './FeedRunningBanner';
import FeedSpinner from './FeedSpinner';

interface Props {
  source: ListingSource;
  state: FeedRowState;
  isRunning: boolean;
  previewFetch?: FetchingPreview;
  lastRun?: IngestStats;
  onOpenDetails: () => void;
  onStopFetch: () => void;
}

/** The row's notices: last error, a fetch or import in progress, the last result. */
const FeedRowStatus: React.FC<Props> = ({ source, state, isRunning, previewFetch, lastRun, onOpenDetails, onStopFetch }) => {
  const { t } = useTranslation('listingFeeds');

  return (
    <>
      {source.lastErrorMessage && (
        <div role="alert" className="mt-2 break-words rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-600">
          {feedErrorText(t, { message: source.lastErrorMessage, code: source.lastErrorCode })}
        </div>
      )}

      {state.fetchingPreview && (
        <div className="mt-2 flex w-full min-w-0 items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-violet-700">
          <FeedSpinner />
          <PreviewFetchProgress fetching={previewFetch} />
          <FetchStopButton sourceName={source.name} stopping={previewFetch?.stopping} onStop={onStopFetch} />
        </div>
      )}

      {isRunning && <FeedRunningBanner live={state.live} onOpen={onOpenDetails} />}

      {lastRun && !isRunning && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
          <span className="min-w-0 break-words">
            {t('runResult', {
              fetched: lastRun.fetched,
              imported: lastRun.imported,
              updated: lastRun.updated,
              failed: lastRun.failed,
            })}
            {(lastRun.deferred ?? 0) > 0 && ` · ${t('deferred')}: ${lastRun.deferred}`}
          </span>
          <button
            type="button"
            onClick={onOpenDetails}
            className="min-h-11 whitespace-nowrap font-semibold text-emerald-800 hover:underline pointer-fine:min-h-0"
          >
            {t('viewDetails')}
          </button>
        </div>
      )}
    </>
  );
};

export default FeedRowStatus;
