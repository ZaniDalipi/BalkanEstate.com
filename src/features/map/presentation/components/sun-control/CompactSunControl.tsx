import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { formatWholeHour, timePeriodGradient } from '../../../domain/sunCompass';
import { CompactSunPanel } from './CompactSunPanel';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The phone card: the hour (tap to open) and its panel. */
export const CompactSunControl: React.FC<Props> = ({ state, isNightMode }) => {
  const { hour, isExpanded, setIsExpanded, timePeriod, isCurrentlyDay } = state;
  return (
    <div className={`
        ${isNightMode ? 'bg-slate-900/95' : 'bg-white/98'}
        backdrop-blur-lg rounded-2xl shadow-md border
        ${isNightMode ? 'border-cyan-500/30' : 'border-neutral-200'}
        transition-all duration-300
        ${isExpanded ? 'p-3 w-[200px]' : 'p-2'}
      `}>
      {/* Compact collapsed view */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
            flex items-center gap-2 w-full
            ${isNightMode ? 'text-white' : 'text-neutral-800'}
          `}
      >
        <div className={`p-1.5 rounded-lg bg-gradient-to-br ${timePeriodGradient(timePeriod)} flex-shrink-0`}>
          <SoftIcon name={isCurrentlyDay ? 'sun' : 'moon'} className="w-5 h-5" />
        </div>
        <span className="text-sm font-semibold">{formatWholeHour(hour)}</span>
        <svg
          className={`w-4 h-4 flex-shrink-0 transition-transform ml-auto ${isExpanded ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && <CompactSunPanel state={state} isNightMode={isNightMode} />}
    </div>
  );
};
