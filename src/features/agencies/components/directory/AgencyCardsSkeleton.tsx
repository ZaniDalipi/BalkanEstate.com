import React from 'react';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Placeholders shaped like the agency cards. */
const AgencyCardsSkeleton: React.FC<{ count: number }> = ({ count }) => (
  <div aria-hidden="true" data-testid="agency-cards-skeleton" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
        <div className={`h-24 sm:h-28 ${SHIMMER}`} />
        <div className="space-y-3 p-5">
          <div className={`h-16 w-16 rounded-xl ${SHIMMER}`} />
          <div className={`h-5 w-2/3 rounded ${SHIMMER}`} />
          <div className={`h-4 w-1/2 rounded ${SHIMMER}`} />
          <div className={`h-14 rounded-xl ${SHIMMER}`} />
          <div className={`h-10 rounded-xl ${SHIMMER}`} />
        </div>
      </div>
    ))}
  </div>
);

export default AgencyCardsSkeleton;
