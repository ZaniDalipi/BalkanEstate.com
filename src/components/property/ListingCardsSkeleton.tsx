import React from 'react';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Placeholder for a heading and a few listing cards. */
const ListingCardsSkeleton: React.FC<{ count?: number }> = ({ count = 2 }) => (
  <div aria-hidden="true" data-testid="listing-cards-skeleton">
    <div className={`mb-4 h-7 w-2/3 rounded ${SHIMMER}`} />
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-neutral-200">
          <div className={`h-44 ${SHIMMER}`} />
          <div className="space-y-2 p-4">
            <div className={`h-5 w-1/2 rounded ${SHIMMER}`} />
            <div className={`h-4 w-3/4 rounded ${SHIMMER}`} />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default ListingCardsSkeleton;
