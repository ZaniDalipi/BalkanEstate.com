import React from 'react';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Placeholders shaped like the agent cards. */
const AgentCardsSkeleton: React.FC<{ count: number }> = ({ count }) => (
  <div aria-hidden="true" data-testid="agent-cards-skeleton" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 mb-8 sm:mb-12">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className={`h-28 ${SHIMMER}`} />
        <div className="space-y-3 p-5">
          <div className={`h-20 w-20 rounded-full ${SHIMMER}`} />
          <div className={`h-5 w-1/2 rounded ${SHIMMER}`} />
          <div className={`h-4 w-3/4 rounded ${SHIMMER}`} />
          <div className={`h-16 rounded-xl ${SHIMMER}`} />
        </div>
      </div>
    ))}
  </div>
);

export default AgentCardsSkeleton;
