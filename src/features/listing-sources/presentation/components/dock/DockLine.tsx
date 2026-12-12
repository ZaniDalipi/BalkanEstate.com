import React from 'react';
import type { DockState } from '../../../domain/progressView';

/** The thin progress line along the card's bottom edge. */
const DockLine: React.FC<Pick<DockState, 'phase' | 'percentage'>> = ({ phase, percentage }) => (
  <div className="h-0.5 bg-gray-100 overflow-hidden relative">
    {phase === 'discovering' ? (
      <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-blue-500 to-transparent" style={{ animation: 'dock-indet 1.4s ease-in-out infinite' }} />
    ) : (
      <div
        className={`h-full transition-all duration-300 ease-out ${
          phase === 'error' ? 'bg-red-400'
          : phase === 'done' ? 'bg-emerald-500'
          : 'bg-gradient-to-r from-emerald-400 to-blue-500'
        }`}
        style={{ width: `${percentage}%` }}
      />
    )}
  </div>
);

export default DockLine;
