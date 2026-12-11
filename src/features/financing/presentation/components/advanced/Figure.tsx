import React from 'react';

/** A label/value row used by the panels' result lists. */
const Figure: React.FC<{ label: string; value: string; strong?: boolean }> = ({ label, value, strong }) => (
  <div className="flex items-baseline justify-between gap-3 py-1.5">
    <dt className={`text-sm ${strong ? 'font-semibold text-neutral-900' : 'text-neutral-700'}`}>{label}</dt>
    <dd className={`text-right tabular-nums text-neutral-900 ${strong ? 'text-base font-bold' : 'text-sm font-semibold'}`}>{value}</dd>
  </div>
);

export default Figure;

/** Short note that says a figure is an assumption or estimate. */
export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="rounded-xl bg-neutral-50 px-3 py-2 text-xs leading-relaxed text-neutral-700">{children}</p>
);
