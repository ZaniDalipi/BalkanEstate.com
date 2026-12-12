import React from 'react';

/** Placeholders shaped like the facts: photo, two lines of text, key facts, amenity tiles. */
const NeighbourhoodFactsSkeleton: React.FC = () => (
  <div className="flex flex-col gap-2" aria-hidden="true">
    <div className="h-24 w-full rounded-lg animate-shimmer" />
    <div className="h-3 w-full rounded animate-shimmer" />
    <div className="h-3 w-4/5 rounded animate-shimmer" />
    <div className="grid grid-cols-2 gap-2 mt-1">
      <div className="h-10 rounded-lg animate-shimmer" />
      <div className="h-10 rounded-lg animate-shimmer" />
    </div>
    <div className="grid grid-cols-3 gap-2">
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-12 rounded-lg animate-shimmer" />)}
    </div>
  </div>
);

export default NeighbourhoodFactsSkeleton;
