import React from 'react';

/** The (now plain) layer behind the glass panes, kept so the page's stacking stays the same. Decorative only. */
export const GlassBackdrop: React.FC = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 print:hidden" />
);
