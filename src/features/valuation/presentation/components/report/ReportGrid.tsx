import React from 'react';

export type Fact = [label: string, value: string];

export const ReportSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-4">
    <h2 className="mb-1.5 break-after-avoid text-[11pt] font-bold text-neutral-900">{title}</h2>
    {children}
  </section>
);

/** Labelled facts in ruled cells. Borders, not fills: browsers drop backgrounds when they print. */
export const ReportGrid: React.FC<{ facts: Fact[] }> = ({ facts }) => (
  <dl className="grid grid-cols-3 border-l border-t border-neutral-300 [&>div:last-child:nth-child(3n+1)]:col-span-3 [&>div:last-child:nth-child(3n+2)]:col-span-2">
    {facts.map(([label, value]) => (
      <div key={label} className="min-w-0 break-inside-avoid border-b border-r border-neutral-300 px-2 py-1.5">
        <dt className="text-[7.5pt] leading-tight text-neutral-600">{label}</dt>
        <dd className="mt-0.5 break-words text-[9.5pt] font-semibold leading-tight text-neutral-900">{value}</dd>
      </div>
    ))}
  </dl>
);
