import React, { useEffect, useRef, useState } from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export interface StatItem { label: string; value: number; color: string; bgActive: string; ringActive: string; icon: SoftIconName; }

const AnimatedStat: React.FC<StatItem> = ({ label, value, color, bgActive, ringActive, icon }) => {
  const prevRef = useRef(value);
  const [bumping, setBumping] = useState(false);

  useEffect(() => {
    if (value !== prevRef.current) {
      setBumping(true);
      const id = setTimeout(() => setBumping(false), 500);
      prevRef.current = value;
      return () => clearTimeout(id);
    }
  }, [value]);

  return (
    <div className={`flex flex-col items-center gap-1 rounded-xl py-2.5 px-1 ring-1 transition-all duration-300 ${
      bumping ? `${bgActive} ${ringActive} shadow-sm` : 'bg-gray-50 ring-gray-100'
    }`} style={{ transform: bumping ? 'scale(1.07)' : 'scale(1)', transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), background 0.3s, box-shadow 0.3s' }}>
      <SoftIcon name={icon} className="w-5 h-5" />
      <span className={`text-xl font-extrabold tabular-nums leading-none ${color}`}
            style={{ transform: bumping ? 'scale(1.18)' : 'scale(1)', display: 'inline-block', transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1)' }}>
        {value}
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 leading-none">{label}</span>
    </div>
  );
};

const StatRow: React.FC<{ items: StatItem[] }> = ({ items }) => (
  <div className="grid grid-cols-5 gap-2">
    {items.map(item => <AnimatedStat key={item.label} {...item} />)}
  </div>
);

export default StatRow;
