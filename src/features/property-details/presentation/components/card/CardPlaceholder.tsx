import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/** Shown in place of a card whose listing has no id or price. */
const CardPlaceholder: React.FC = () => (
  <div className="bg-white rounded-2xl overflow-hidden shadow-lg border-2 border-neutral-200 w-full flex flex-col">
    <div className="w-full h-36 sm:h-40 md:h-44 bg-gradient-to-br from-neutral-100 via-neutral-200 to-neutral-300 flex items-center justify-center">
      <SoftIcon name="building" className="w-12 h-12 opacity-70" />
    </div>
    <div className="p-2.5 sm:p-3.5">
      <div className="h-3.5 bg-neutral-200 rounded w-3/4 mb-1.5 animate-pulse" />
      <div className="h-2.5 bg-neutral-200 rounded w-1/2 mb-2.5 animate-pulse" />
      <div className="grid grid-cols-2 xs:grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-9 bg-neutral-100 rounded-lg animate-pulse" />
        ))}
      </div>
    </div>
  </div>
);

export default CardPlaceholder;
