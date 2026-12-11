import React from 'react';

/** A neighbourhood card's shape, shimmering while the cards load or the filter changes. */
const NeighbourhoodCardSkeleton: React.FC = () => (
  <div aria-hidden="true" className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-md">
    <div className="h-36 animate-shimmer" />
    <div className="p-4 flex flex-col gap-4">
      <div className="h-16 rounded-xl animate-shimmer" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map(i => <div key={i} className="h-14 rounded-xl animate-shimmer" />)}
      </div>
      <div className="h-2 rounded-full animate-shimmer" />
      <div className="h-11 rounded-lg animate-shimmer" />
    </div>
  </div>
);

export const NeighbourhoodCardSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div role="status" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: count }, (_, i) => <NeighbourhoodCardSkeleton key={i} />)}
  </div>
);

export default NeighbourhoodCardSkeleton;
