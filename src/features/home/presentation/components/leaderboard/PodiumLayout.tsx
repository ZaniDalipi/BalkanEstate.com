import React from 'react';
import { PODIUM_ORDER } from '../../../domain/leaderboard';

interface PodiumLayoutProps<T> {
  entries: readonly T[];
  keyOf: (entry: T) => string;
  /** Pillar heights of the desktop podium, in visual order: 2nd, 1st, 3rd. */
  heights: readonly [number, number, number];
  /** Pillar height when only one or two are ranked. */
  shortHeight: number;
  maxWidth: string;
  desktopStyle: React.CSSProperties;
  renderCard: (entry: T, rank: number, podiumHeight: number) => React.ReactNode;
}

/**
 * Three ranked: a 2–1–3 podium on wider screens and a plain stack on phones
 * (no pillars: stacked cards have nothing to stand on). One or two: a row.
 */
export function PodiumLayout<T>({ entries, keyOf, heights, shortHeight, maxWidth, desktopStyle, renderCard }: PodiumLayoutProps<T>) {
  if (entries.length === 3) {
    return (
      <>
        <div className="hidden sm:flex" style={{ maxWidth, alignItems: 'flex-end', justifyContent: 'center', padding: '0 1rem', ...desktopStyle }}>
          {PODIUM_ORDER.map((dataIndex, visualIndex) => (
            <React.Fragment key={keyOf(entries[dataIndex])}>{renderCard(entries[dataIndex], dataIndex, heights[visualIndex])}</React.Fragment>
          ))}
        </div>
        <div className="sm:hidden flex flex-col items-center gap-6 px-4 pt-4 pb-10">
          {[0, 1, 2].map((dataIndex) => (
            <React.Fragment key={keyOf(entries[dataIndex])}>{renderCard(entries[dataIndex], dataIndex, 0)}</React.Fragment>
          ))}
        </div>
      </>
    );
  }
  if (entries.length === 0) return null;
  return (
    <div style={{ maxWidth, margin: '0 auto', display: 'flex', justifyContent: 'center', gap: '1.5rem', padding: '0 1rem', flexWrap: 'wrap' }}>
      {entries.map((entry, i) => (
        <React.Fragment key={keyOf(entry)}>{renderCard(entry, i, shortHeight)}</React.Fragment>
      ))}
    </div>
  );
}
