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

const R = 40;
const C = 2 * Math.PI * R;

/** Total cost with financing, by part. The text legend next to it carries the same data. */
const CostDonut: React.FC<CostDonutProps> = ({ segments, centerLabel, centerValue, describe }) => {
  let offset = 0;
  const arcs = segments.filter((s) => s.sharePct > 0).map((s) => {
    const len = (s.sharePct / 100) * C;
    const arc = { s, len, offset };
    offset += len;
    return arc;
  });
  const size = centerValue.length > 12 ? 7.5 : 9.5;
  return (
    <svg viewBox="0 0 100 100" className="h-48 w-48 sm:h-56 sm:w-56 flex-shrink-0" role="img" aria-label={`${centerLabel}: ${centerValue}`}>
      <g transform="rotate(-90 50 50)">
        <circle cx="50" cy="50" r={R} fill="none" stroke="#E9ECEF" strokeWidth="12" />
        {arcs.map(({ s, len, offset: o }) => (
          <circle
            key={s.id}
            cx="50" cy="50" r={R} fill="none" stroke={SEGMENT_COLOR[s.id]} strokeWidth="12"
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-o}
          >
            <title>{describe(s)}</title>
          </circle>
        ))}
      </g>
      <text x="50" y="42" textAnchor="middle" className="fill-neutral-600" style={{ fontSize: '5.5px', fontWeight: 600 }}>{centerLabel}</text>
      <text x="50" y="55" textAnchor="middle" className="fill-neutral-900" style={{ fontSize: `${size}px`, fontWeight: 800 }}>{centerValue}</text>
    </svg>
  );
};

export default CostDonut;
