import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProcessedItem } from '../../../domain/ingestProgress';
import { externalHref } from '@/src/shared/utils/externalUrl';

const BADGE_CLS: Record<ProcessedItem['status'], string> = {
  imported: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  updated:  'bg-blue-100 text-blue-700 ring-blue-200',
  deferred: 'bg-amber-100 text-amber-700 ring-amber-200',
  failed:   'bg-red-100 text-red-700 ring-red-200',
};

const BADGE_KEY: Record<ProcessedItem['status'], string> = {
  imported: 'statNew',
  updated:  'statUpdated',
  deferred: 'statQueued',
  failed:   'statFailed',
};

const FeedItem: React.FC<{ item: ProcessedItem; isFirst: boolean }> = memo(({ item, isFirst }) => {
  const { t } = useTranslation('listingFeeds');
  return (
    <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-gray-50 last:border-0"
         style={{ animation: isFirst ? 'slide-up-in 0.25s ease-out forwards' : 'none' }}>
      <span className={`text-[10px] font-bold uppercase tracking-wide rounded-full px-2 py-0.5 ring-1 flex-shrink-0 ${BADGE_CLS[item.status]}`}>
        {t(BADGE_KEY[item.status])}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-800 font-medium truncate leading-tight">{item.title || item.id}</p>
        {item.url && (
          <a href={externalHref(item.url)} target="_blank" rel="noopener noreferrer nofollow"
             className="text-[11px] text-gray-400 hover:text-blue-500 truncate block transition-colors"
             onClick={e => e.stopPropagation()}>
            {item.url}
          </a>
        )}
      </div>
    </div>
  );
});
FeedItem.displayName = 'FeedItem';

export default FeedItem;
