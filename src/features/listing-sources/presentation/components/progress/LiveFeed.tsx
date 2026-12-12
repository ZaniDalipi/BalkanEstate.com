import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProcessedItem } from '../../../domain/ingestProgress';
import type { ProgressPhase } from '../../../domain/progressView';
import FeedItem from './FeedItem';

interface Props { recentItems: ProcessedItem[]; isRunning: boolean; phase: ProgressPhase }

/** The listings as they are processed, newest first, scrolled as new ones arrive. */
const LiveFeed: React.FC<Props> = ({ recentItems, isRunning, phase }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = feedRef.current.scrollHeight;
  }, [recentItems.length]);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {recentItems.length > 0 ? t('listingsProcessedCount', { count: recentItems.length }) : t('liveActivityLabel')}
        </p>
        {isRunning && phase === 'syncing' && (
          <span className="text-[10px] text-emerald-600 font-mono flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/>
            {t('liveBadge')}
          </span>
        )}
      </div>
      {recentItems.length === 0 ? (
        <div className="text-center py-7 bg-gray-50/70 rounded-xl border border-dashed border-gray-200">
          <p className="text-sm text-gray-400">
            {phase === 'discovering' ? t('lookingForListings') :
             phase === 'syncing' ? t('waitingForFirstItem') :
             t('noItemsProcessed')}
          </p>
        </div>
      ) : (
        <div ref={feedRef} className="rounded-xl border border-gray-100 bg-white overflow-y-auto" style={{ maxHeight: 240 }}>
          {recentItems.slice().reverse().map((item, i) => (
            <FeedItem key={`${item.id}-${i}`} item={item} isFirst={i === 0 && isRunning} />
          ))}
        </div>
      )}
    </div>
  );
};

export default LiveFeed;
