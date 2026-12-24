import React from 'react';
import { FadeIn, Skeleton } from '@/src/shared/components/ui/Animations';

/** Three plan-card placeholders while the catalogue loads. */
const PlansSkeleton: React.FC = () => (
  <FadeIn>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-2xl p-6 shadow-lg" style={{ animationDelay: `${i * 100}ms` }}>
          <Skeleton variant="rectangular" height={24} className="rounded-lg mb-4 w-1/2 mx-auto" />
          <Skeleton variant="text" className="w-3/4 mx-auto mb-2" />
          <Skeleton variant="rectangular" height={48} className="rounded-lg w-2/3 mx-auto my-6" />
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Skeleton variant="rounded" height={60} />
            <Skeleton variant="rounded" height={60} />
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((j) => (
              <Skeleton key={j} variant="text" className={j === 4 ? 'w-1/2' : 'w-full'} />
            ))}
          </div>
          <Skeleton variant="rounded" height={48} className="mt-6" />
        </div>
      ))}
    </div>
  </FadeIn>
);

export default PlansSkeleton;
