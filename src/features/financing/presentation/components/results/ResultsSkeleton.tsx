import React from 'react';
import { GLASS_CARD } from '../glassStyles';

const BAR = 'rounded-lg bg-slate-900/[0.07] animate-shimmer';

/** Placeholders shaped like the results, shown while they refresh. */
const ResultsSkeleton: React.FC = () => (
  <div aria-hidden="true" className="space-y-6">
    <div className={`${GLASS_CARD} space-y-3 px-4 py-6`}>
      <div className={`mx-auto h-12 w-12 rounded-2xl ${BAR}`} />
      <div className={`mx-auto h-4 w-48 ${BAR}`} />
      <div className={`mx-auto h-14 w-44 rounded-2xl ${BAR}`} />
      <div className={`mx-auto h-4 w-40 ${BAR}`} />
    </div>
    <div className="grid grid-cols-1 gap-2.5 @2xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${GLASS_CARD} flex h-[72px] items-center gap-3 p-3.5`}>
          <div className={`h-11 w-11 rounded-2xl ${BAR}`} />
          <div className={`h-4 flex-1 ${BAR}`} />
          <div className={`h-6 w-20 ${BAR}`} />
        </div>
      ))}
    </div>
  </div>
);

export default ResultsSkeleton;
