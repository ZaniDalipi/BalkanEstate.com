import React from 'react';

/**
 * Soft colour washes behind the glass shell, so the frosted surfaces have
 * something to blur. Decorative and static (no animation to reduce).
 */
const GlassWash: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-sky-200/50 blur-3xl" />
    <div className="absolute -right-20 top-1/3 h-64 w-64 rounded-full bg-indigo-200/40 blur-3xl" />
    <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-emerald-100/50 blur-3xl" />
  </div>
);

export default GlassWash;
