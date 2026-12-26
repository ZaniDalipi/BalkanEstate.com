import React from 'react';
import HeroFigure from './HeroFigure';

const TONE = {
  emerald: 'bg-emerald-500/25 hover:bg-emerald-500/35',
  blue: 'bg-blue-500/25 hover:bg-blue-500/35',
  violet: 'bg-violet-500/25 hover:bg-violet-500/35',
} as const;

interface HeroStatProps {
  tone: keyof typeof TONE;
  value?: number;
  label: string;
}

/** One figure in a directory hero. Fills its grid cell, so a row stays level when one label wraps. */
const HeroStat: React.FC<HeroStatProps> = ({ tone, value, label }) => (
  <div className={`h-full min-w-0 rounded-xl border border-white/20 p-3 text-center backdrop-blur-md transition-colors sm:rounded-2xl sm:p-4 lg:p-6 ${TONE[tone]}`}>
    <div className="mb-1 text-2xl font-bold text-white sm:text-3xl lg:text-4xl"><HeroFigure value={value} /></div>
    <div className="break-words text-[10px] font-medium uppercase tracking-wide text-white/60 sm:text-xs lg:text-sm">{label}</div>
  </div>
);

export default HeroStat;
