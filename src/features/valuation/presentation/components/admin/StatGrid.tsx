import React from 'react';

export const StatGrid: React.FC<{ items: [string, string | number][] }> = ({ items }) => (
  <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {items.map(([label, value]) => (
      <div key={label} className="rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
        <dt className="text-xs text-neutral-500">{label}</dt>
        <dd className="mt-1 text-xl font-bold tabular-nums text-neutral-900">{value}</dd>
      </div>
    ))}
  </dl>
);

const raw = (id: unknown) => (typeof id === 'object' && id ? Object.values(id as Record<string, unknown>).join(' · ') : String(id ?? '—'));

export const BucketList: React.FC<{ title: string; items: { _id: unknown; n: number }[]; label?: (id: string) => string }> = ({ title, items, label }) => (
  <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-900/5">
    <h4 className="text-sm font-semibold text-neutral-800">{title}</h4>
    <ul className="mt-2 space-y-1 text-sm">
      {items.length === 0 && <li className="text-neutral-400">—</li>}
      {items.map((b) => (
        <li key={JSON.stringify(b._id)} className="flex justify-between gap-2">
          <span className="truncate text-neutral-700">{label && typeof b._id === 'string' ? label(b._id) : raw(b._id)}</span>
          <span className="font-semibold tabular-nums">{b.n}</span>
        </li>
      ))}
    </ul>
  </div>
);
