import React from 'react';
import { formatCount } from '../../domain/explorerStats';
import type { ExplorerStats } from '../../domain/explorerTypes';

interface Props {
  stats: ExplorerStats;
  code: string;
  pick?: 'total' | 'sale' | 'rent';
  className?: string;
}

/**
 * One number from the live statistics: a shimmering placeholder while it
 * loads, a dash if it could not be loaded, the figure (zero included) once
 * known. The placeholder has the figure's width, so nothing shifts.
 */
export const CountryCount: React.FC<Props> = ({ stats, code, pick = 'total', className = '' }) => {
  if (stats.status === 'loading') {
    return <span aria-hidden="true" className={`inline-block h-[1em] w-[2.6em] animate-shimmer rounded bg-[var(--bx-shimmer)] align-middle ${className}`} />;
  }
  if (stats.status === 'error') return <span className={`inline-block min-w-[2.6em] ${className}`} aria-label="–">–</span>;
  const n = stats.byCode[code]?.[pick] ?? 0;
  return <span className={`inline-block min-w-[2.6em] tabular-nums ${className}`}>{formatCount(n)}</span>;
};
