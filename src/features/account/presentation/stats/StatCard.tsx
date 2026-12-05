import React from 'react';

interface Props {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtext?: string;
  color: string;
}

/** One number on a coloured card. */
const StatCard: React.FC<Props> = ({ icon, label, value, subtext, color }) => (
  <div className={`bg-gradient-to-br ${color} rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow`}>
    <div className="flex items-center justify-between mb-2">
      <div className="text-white/80">{icon}</div>
    </div>
    <div className="text-3xl font-bold text-white mb-1">{value}</div>
    <div className="text-sm font-medium text-white/90">{label}</div>
    {subtext && <div className="text-xs text-white/70 mt-1">{subtext}</div>}
  </div>
);

export default StatCard;
