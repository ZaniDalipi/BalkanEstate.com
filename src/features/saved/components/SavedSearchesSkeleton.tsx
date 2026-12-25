import React from 'react';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Placeholder rows while the saved searches load. */
const SavedSearchesSkeleton: React.FC = () => (
  <div aria-hidden="true" data-testid="saved-searches-skeleton" className="space-y-4">
    {Array.from({ length: 3 }, (_, i) => (
      <div key={i} className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white p-4 shadow-md">
        <div className={`h-6 w-1/2 rounded ${SHIMMER}`} />
        <div className={`h-8 w-20 rounded-full ${SHIMMER}`} />
      </div>
    ))}
  </div>
);

export default SavedSearchesSkeleton;
