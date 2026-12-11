import React from 'react';

/** Placeholders shaped like the results, shown while they refresh. */
const ResultsSkeleton: React.FC = () => (
  <div aria-hidden="true" className="space-y-4">
    <div className="mx-auto h-5 w-48 rounded bg-neutral-200 animate-shimmer" />
    <div className="mx-auto h-14 w-56 rounded-xl bg-neutral-200 animate-shimmer" />
    <div className="mx-auto h-4 w-40 rounded bg-neutral-200 animate-shimmer" />
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-neutral-200 animate-shimmer" />)}
    </div>
  </div>
);

export default ResultsSkeleton;
