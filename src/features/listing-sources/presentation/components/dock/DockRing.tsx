import React from 'react';
import type { DockState } from '../../../domain/progressView';

/** The card's progress ring: spinning while discovering, filled to the percentage, a tick or a cross when over. */
const DockRing: React.FC<Pick<DockState, 'phase' | 'percentage'>> = ({ phase, percentage }) => {
  const ringColor =
    phase === 'error' ? 'stroke-red-500'
    : phase === 'done' ? 'stroke-emerald-500'
    : 'stroke-blue-500';

  return (
    <div className="relative flex-shrink-0 w-9 h-9">
      <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="15" fill="none" className="stroke-gray-200" strokeWidth="3" />
        {phase === 'discovering' ? (
          // Indeterminate: rotating arc
          <circle
            cx="18" cy="18" r="15" fill="none"
            className="stroke-blue-500 origin-center"
            strokeWidth="3" strokeLinecap="round"
            strokeDasharray="24 94.25"
            style={{ animation: 'dock-spin 1.1s linear infinite', transformOrigin: '18px 18px' }}
          />
        ) : (
          <circle
            cx="18" cy="18" r="15" fill="none"
            className={ringColor}
            strokeWidth="3" strokeLinecap="round"
            strokeDasharray={`${(percentage / 100) * 94.25} 94.25`}
            style={{ transition: 'stroke-dasharray 0.3s ease' }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {phase === 'done' ? (
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : phase === 'error' ? (
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : phase === 'discovering' ? (
          <span className="text-[9px] font-bold uppercase text-blue-600">…</span>
        ) : (
          <span className="text-[10px] font-bold tabular-nums text-gray-700">{percentage}%</span>
        )}
      </div>
    </div>
  );
};

export default DockRing;
