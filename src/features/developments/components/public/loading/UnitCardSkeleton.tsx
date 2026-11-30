import React from 'react';
import { GLASS_CARD } from '../story/glassButtons';
import { Shimmer } from '../../shared/Shimmer';

/** A unit card's placeholder, shaped like the real one so nothing jumps when the homes arrive. */
export const UnitCardSkeleton: React.FC = () => (
  <div aria-hidden="true" className={`${GLASS_CARD} flex flex-col rounded-[28px] p-5`}>
    <div className="flex items-start gap-4">
      <div className="min-w-0 flex-1 space-y-2.5">
        <Shimmer className="h-3 w-32" />
        <Shimmer className="h-7 w-20 rounded-lg" />
        <Shimmer className="h-3 w-16" />
      </div>
      <Shimmer className="h-[72px] w-[72px] rounded-xl" />
    </div>
    <Shimmer className="mt-3 h-6 w-24" />
    <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-slate-900/[0.025] px-4 py-3.5">
      <Shimmer className="h-4 w-16" />
      <Shimmer className="h-4 w-12" />
      <Shimmer className="h-4 w-20" />
      <Shimmer className="h-4 w-14" />
    </div>
    <div className="mt-6 flex items-end justify-between border-t border-slate-100 pt-4">
      <div className="space-y-2">
        <Shimmer className="h-7 w-28 rounded-lg" />
        <Shimmer className="h-3 w-16" />
      </div>
      <Shimmer className="h-11 w-11" />
    </div>
  </div>
);
