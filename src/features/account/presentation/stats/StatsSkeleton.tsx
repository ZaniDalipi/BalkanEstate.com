import React from 'react';
import { useReducedMotion } from 'framer-motion';

const BAR = 'bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Placeholders shaped like the title, refresh button and six cards, shimmering while the numbers load. */
const StatsSkeleton: React.FC = () => {
  const still = useReducedMotion();
  const bar = `${BAR} ${still ? '' : 'animate-shimmer'}`;
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex items-center justify-between">
        <div className={`h-8 rounded w-48 ${bar}`} />
        <div className={`h-10 rounded w-32 ${bar}`} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className={`h-32 rounded-xl ${bar}`} />)}
      </div>
    </div>
  );
};

export default StatsSkeleton;
