import React from 'react';

/**
 * Soft colour washes behind the glass shell, so the frosted surfaces have
 * something to blur. Decorative and static (no animation to reduce).
 */
const GlassWash: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
  </div>
);

export default GlassWash;
