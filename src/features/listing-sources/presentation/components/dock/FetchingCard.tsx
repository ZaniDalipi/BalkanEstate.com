import React from 'react';
import type { FetchingPreview } from '../../../domain/ingestProgress';
import { useListingIngestProgressContext } from '../../context/ListingIngestProgressContext';
import PreviewFetchProgress, { usePreviewFetchLabel } from '../PreviewFetchProgress';
import FetchStopButton from '../FetchStopButton';

interface FetchingCardProps {
  fetching: FetchingPreview;
}

/**
 * Compact dock card shown while a preview fetch is in flight. Gives the user
 * confidence the fetch is alive even when they navigate away from the feeds
 * page — the actual review modal pops up at the same place once items arrive.
 */
const FetchingCard: React.FC<FetchingCardProps> = ({ fetching }) => {
  const label = usePreviewFetchLabel(fetching, 'dock');
  const { stopPreview } = useListingIngestProgressContext();
  // When the server can't be told, the button comes back so it can be tried again.
  const stop = () => void stopPreview(fetching.sourceId).catch(() => undefined);
  return (
    <div className="bg-white rounded-2xl shadow-lg shadow-black/15 border border-gray-200 overflow-hidden animate-slide-up">
      <div className="px-3 sm:px-4 py-3 flex items-center gap-3">
        <div className="relative flex-shrink-0 w-9 h-9">
          <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="15" fill="none" className="stroke-gray-200" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15" fill="none"
              className="stroke-blue-500 origin-center"
              strokeWidth="3" strokeLinecap="round"
              strokeDasharray="24 94.25"
              style={{ animation: 'dock-spin 1.1s linear infinite', transformOrigin: '18px 18px' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[9px] font-bold text-blue-600 tabular-nums">
              {fetching.found > 0 ? (fetching.found > 999 ? '999+' : fetching.found) : '…'}
            </span>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-gray-900 truncate">{fetching.sourceName}</div>
          <div className="text-xs text-gray-500 truncate tabular-nums">
            {label}
          </div>
        </div>
        <FetchStopButton sourceName={fetching.sourceName} stopping={fetching.stopping} onStop={stop} />
      </div>
      <PreviewFetchProgress fetching={fetching} variant="edge" />
    </div>
  );
};

export default FetchingCard;
