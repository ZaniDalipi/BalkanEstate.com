import React from 'react';

/** The small label above a home section's title: plain text, no pill or icon. */
export const HomeEyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{children}</p>
);
