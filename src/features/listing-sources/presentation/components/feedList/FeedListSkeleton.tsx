import React from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/src/shared/components/ui/Animations';

const BAR = 'motion-reduce:animate-none';

/** Placeholder feed cards, shaped like ListingFeedRow, while the list loads. */
const FeedListSkeleton: React.FC<{ rows?: number }> = ({ rows = 2 }) => {
  const { t } = useTranslation('common');
  return (
  <div className="space-y-3" role="status" aria-busy="true" aria-label={t('loading')}>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="rounded-2xl border border-white/50 bg-white/60 p-3 shadow-sm sm:p-4">
        <div className="flex gap-3">
          <Skeleton animation="wave" variant="rounded" width={16} height={16} className={`mt-1 flex-shrink-0 ${BAR}`} />
          <div className="min-w-0 flex-1 space-y-2.5">
            <Skeleton animation="wave" className={`max-w-[12rem] ${BAR}`} />
            <Skeleton animation="wave" className={`h-3 max-w-[18rem] ${BAR}`} />
            <Skeleton animation="wave" className={`h-3 max-w-[14rem] ${BAR}`} />
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Skeleton animation="wave" variant="rounded" height={40} className={`col-span-2 ${BAR}`} />
              <Skeleton animation="wave" variant="rounded" height={40} className={BAR} />
              <Skeleton animation="wave" variant="rounded" height={40} className={BAR} />
            </div>
          </div>
        </div>
      </div>
    ))}
  </div>
  );
};

export default FeedListSkeleton;
