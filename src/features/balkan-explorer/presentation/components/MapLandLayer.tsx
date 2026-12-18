import React, { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { CONTEXT_OUTLINE, MAP_STEP, countryGeometry, dotsFor } from '../../data/balkanMap';
import type { ExplorerCountry } from '../../domain/explorerTypes';
import { MAP_HEIGHT, MAP_WIDTH, type Point } from '../../domain/mapProjection';

interface Props {
  countries: readonly ExplorerCountry[];
  selectedKey: string | null;
  hoveredKey: string | null;
  /** Where the dotted reveal spreads from (the hub country's anchor). */
  revealFrom: Point;
  revealed: boolean;
  reduceMotion: boolean;
  maskId: string;
  /** The camera's zoom (view width / map width): strokes are multiplied by it so lines and dots keep their size on screen. */
  k: number;
  onHover: (key: string | null) => void;
  onSelect: (key: string) => void;
}

/**
 * The land: neighbouring countries in a quiet neutral, then the ten supported
 * countries as a soft fill, a dotted pattern and a blue outline. The dots
 * appear through a mask that grows from `revealFrom`; the hover/selected
 * emphasis is plain CSS transitions on opacity and stroke, so it never
 * touches layout. Memoised: it re-renders only when the emphasis changes.
 */
const MapLandLayerBase: React.FC<Props> = ({ countries, selectedKey, hoveredKey, revealFrom, revealed, reduceMotion, maskId, k, onHover, onSelect }) => {
  const focusKey = hoveredKey ?? selectedKey;
  // Once the dots have spread over the map the reveal mask is dropped: masks are costly to redraw on phones.
  const [revealDone, setRevealDone] = useState(reduceMotion);
  return (
    <>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={MAP_WIDTH} height={MAP_HEIGHT}>
          <motion.circle
            cx={revealFrom.x} cy={revealFrom.y} fill="white"
            initial={{ r: reduceMotion ? 1500 : 0 }}
            animate={{ r: revealed ? 1500 : 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.3, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            onAnimationComplete={() => { if (revealed) setRevealDone(true); }}
          />
        </mask>
        {/* Finer, fainter dots between the main ones: a tiled pattern, so the denser land costs no extra geometry. */}
        <pattern id={`${maskId}-fine`} patternUnits="userSpaceOnUse" width={MAP_STEP / 2} height={MAP_STEP / 2}>
          <circle cx={MAP_STEP / 4} cy={MAP_STEP / 4} r={0.95 * k} fill="var(--bx-dot-fine)" />
        </pattern>
      </defs>
      <motion.g initial={{ opacity: reduceMotion ? 1 : 0 }} animate={{ opacity: revealed ? 1 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.5 }}>
        <path d={CONTEXT_OUTLINE} fill="var(--bx-ctx-fill)" />
        <path d={dotsFor('ctx')} fill="none" stroke="var(--bx-ctx-dot)" strokeWidth={2.6 * k} strokeLinecap="round" />
      </motion.g>
      <g mask={revealDone ? undefined : `url(#${maskId})`}>
        {countries.map((c) => {
          const geo = countryGeometry(c.code);
          if (!geo) return null;
          const active = focusKey === c.key;
          const dim = focusKey !== null && !active;
          return (
            <g key={c.key} data-country={c.key} style={{ opacity: dim ? 0.5 : 1, transition: 'opacity 300ms ease' }}>
              <path
                d={geo.d} fill={active ? 'var(--bx-land-active)' : 'var(--bx-land)'}
                stroke="var(--bx-outline)" strokeWidth={(active ? 2.2 : 1.1) * k} strokeLinejoin="round"
                style={{ transition: 'fill 300ms ease, stroke-width 300ms ease', cursor: 'pointer', pointerEvents: 'all' }}
                onPointerEnter={(e) => { if (e.pointerType !== 'touch') onHover(c.key); }}
                onPointerLeave={() => onHover(null)}
                onClick={() => onSelect(c.key)}
              />
              <path d={geo.d} fill={`url(#${maskId}-fine)`} style={{ pointerEvents: 'none' }} />
              <path d={dotsFor(c.code)} fill="none" stroke="var(--bx-dot)" strokeWidth={3 * k} strokeLinecap="round" style={{ pointerEvents: 'none' }} />
            </g>
          );
        })}
      </g>
    </>
  );
};

export const MapLandLayer = memo(MapLandLayerBase);
