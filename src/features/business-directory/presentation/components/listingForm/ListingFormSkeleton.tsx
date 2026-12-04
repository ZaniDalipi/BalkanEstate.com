import React from 'react';
import { useReducedMotion } from 'framer-motion';

const BLOCKS = ['h-28', 'h-40', 'h-56', 'h-40'];

/** Placeholders shaped like the listing form (its banner, then its cards) while the form's code loads. */
const ListingFormSkeleton: React.FC = () => {
  const shimmer = useReducedMotion()
    ? 'bg-neutral-200'
    : 'animate-shimmer bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';
  return (
    <div className="min-h-screen bg-neutral-50" aria-busy="true">
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900">
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-3">
          <div className="h-4 w-20 rounded bg-white/20" />
          <div className="h-8 w-64 rounded bg-white/20" />
          <div className="h-4 w-48 rounded bg-white/10" />
        </div>
      </div>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {BLOCKS.map((h, i) => <div key={i} className={`${h} rounded-2xl ${shimmer}`} />)}
      </div>
    </div>
  );
};

export default ListingFormSkeleton;
