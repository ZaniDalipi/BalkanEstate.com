import React from 'react';
import { Skeleton } from '@/src/shared/components/ui/Animations';

const SHIMMER = 'motion-reduce:animate-none';

/** Placeholder shaped like the price history chart: title, three tiles, plot. */
const PriceHistorySkeleton: React.FC = () => (
  <div data-testid="price-history-skeleton" aria-busy="true" className="w-full">
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="space-y-2">
        <Skeleton animation="wave" variant="rounded" width={192} height={24} className={SHIMMER} />
        <Skeleton animation="wave" variant="rounded" width={288} height={12} className={SHIMMER} />
      </div>
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} animation="wave" variant="rounded" width={80} height={44} className={SHIMMER} />
        ))}
      </div>
    </div>
    <Skeleton animation="wave" variant="rounded" height={256} className={`w-full rounded-xl ${SHIMMER}`} />
  </div>
);

export default PriceHistorySkeleton;
