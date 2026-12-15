import React from 'react';

/** Three card-shaped placeholders while the requests load. */
const ViewingListSkeleton: React.FC = () => (
  <div className="space-y-4" aria-hidden="true">
    {[1, 2, 3].map(i => (
      <div key={i} className="bg-white/30 backdrop-blur-sm border border-white/40 rounded-2xl p-5 animate-pulse">
        <div className="flex gap-4">
          <div className="w-20 h-20 bg-neutral-200/50 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-neutral-200/50 rounded w-3/4" />
            <div className="h-3 bg-neutral-200/40 rounded w-1/2" />
            <div className="h-3 bg-neutral-200/40 rounded w-1/3" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export default ViewingListSkeleton;
