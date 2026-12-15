import React from 'react';
import { useAnimatedCounter } from '../../hooks/useAnimatedCounter';

// Quick stat component for hero header
interface QuickStatProps {
  label: string;
  value: number;
  change?: number;
  icon: React.ReactNode;
  loading?: boolean;
}

const QuickStat: React.FC<QuickStatProps> = ({ label, value, change, icon, loading }) => {
  const animatedValue = useAnimatedCounter(loading ? 0 : value, 1200);

  if (loading) {
    return (
      <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 animate-pulse">
        <div className="h-4 bg-white/20 rounded w-16 mb-2" />
        <div className="h-6 bg-white/20 rounded w-12" />
      </div>
    );
  }

  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 hover:bg-white/15 transition-all group">
      <div className="flex items-center gap-2 mb-1">
        <div className="p-1 rounded-lg bg-white/90 shadow-sm">
          {icon}
        </div>
        <span className="text-white/70 text-xs font-medium">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-white group-hover:scale-105 transition-transform">
          {animatedValue.toLocaleString()}
        </span>
        {change !== undefined && (
          <span className={`text-xs font-semibold flex items-center gap-0.5 ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {change >= 0 ? '↑' : '↓'}
            {Math.abs(change)}%
          </span>
        )}
      </div>
    </div>
  );
};

export default QuickStat;
