import React from 'react';
import type { CostSegment } from '../../../domain/costSegments';
import { SEGMENT_COLOR } from './segmentColors';

interface CostDonutProps {
  segments: CostSegment[];
  centerLabel: string;
  centerValue: string;
  /** Accessible name per segment, e.g. "Interest: 47.946 € (26,6 %)". */
  describe: (s: CostSegment) => string;
}

const R = 42;
const C = 2 * Math.PI * R;
/** Small gap between parts so each reads as its own piece of glass. */
const GAP = 1.6;

/** Total cost with financing, by part. The text legend next to it carries the same data. */
const CostDonut: React.FC<CostDonutProps> = ({ segments, centerLabel, centerValue, describe }) => {
  let offset = 0;
  const visible = segments.filter((s) => s.sharePct > 0);
  const gap = visible.length > 1 ? GAP : 0;
  const arcs = visible.map((s) => {
    const len = (s.sharePct / 100) * C;
    const arc = { s, len: Math.max(len - gap, 0.01), offset };
    offset += len;
    return arc;
  });
  return (
    <div className="relative h-56 w-56 flex-shrink-0" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_6px_14px_rgba(15,23,42,0.10)]" aria-hidden="true">
        <g transform="rotate(-90 50 50)">
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(15,23,42,0.06)" strokeWidth="11" />
          {arcs.map(({ s, len, offset: o }) => (
            <circle
              key={s.id}
              cx="50" cy="50" r={R} fill="none" stroke={SEGMENT_COLOR[s.id]} strokeWidth="11"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-o}
            >
              <title>{describe(s)}</title>
            </circle>
          ))}
        </g>
        <circle cx="50" cy="50" r="34" fill="rgba(255,255,255,0.75)" />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
        <span className="text-[11px] font-semibold leading-tight text-neutral-600 [text-wrap:balance]">{centerLabel}</span>
        <span className="mt-1 whitespace-nowrap text-xl font-extrabold tabular-nums text-neutral-900">{centerValue}</span>
      </div>
    </div>
  );
};

export default CostDonut;
