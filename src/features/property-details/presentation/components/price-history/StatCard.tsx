import React from 'react';

/** One figure of the stats row: label, value and an optional line under it. */
interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, sub, color }) => (
  <div className="bg-white rounded-xl border border-neutral-100 px-3 py-3 sm:px-4">
    <p className="text-[10px] sm:text-xs uppercase tracking-wider text-neutral-400 font-semibold mb-0.5">{label}</p>
    <p className={`text-sm sm:text-base font-black ${color ?? 'text-neutral-900'}`}>{value}</p>
    {sub && <p className="text-[10px] sm:text-xs text-neutral-400 mt-0.5">{sub}</p>}
  </div>
);

export default StatCard;
