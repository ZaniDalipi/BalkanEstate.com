import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { isLitArc, type CoverageArc } from '../../domain/coverageArcs';

interface Props {
  arcs: readonly CoverageArc[];
  /** ISO code of the selected or hovered country: its links stay lit, the rest recede. */
  focusCode: string | null;
  /** A country is chosen (the map is zoomed in on it): the other links all but disappear. */
  zoomed: boolean;
  drawn: boolean;
  reduceMotion: boolean;
  /** The camera's zoom (view width / map width): keeps line widths the same size on screen. */
  k: number;
}

/**
 * Coverage links between countries (not routes, not activity), each drawn
 * progressively once the section is seen. The lights that travel along them
 * are drawn separately (LinkLights), on a layer of their own.
 */
const AnimatedConnectionsBase: React.FC<Props> = ({ arcs, focusCode, zoomed, drawn, reduceMotion, k }) => {
  const unlit = zoomed ? 0.05 : 0.18;
  return (
    <g fill="none" pointerEvents="none" aria-hidden="true">
      <defs>
        <linearGradient id="bx-link" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--bx-link-a)" /><stop offset="1" stopColor="var(--bx-link-b)" />
        </linearGradient>
      </defs>
      {arcs.map((l) => {
        const lit = isLitArc(l, focusCode);
        return (
          <g key={l.id} style={{ opacity: lit ? 1 : unlit, transition: 'opacity 400ms ease' }}>
            <motion.path
              d={l.d} stroke="url(#bx-link)" strokeWidth={(lit && focusCode ? 2.4 : 1.6) * k} strokeLinecap="round"
              initial={{ pathLength: reduceMotion ? 1 : 0, opacity: reduceMotion ? 1 : 0 }}
              animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : l.delay, ease: 'easeInOut' }}
            />
          </g>
        );
      })}
    </g>
  );
};

export const AnimatedConnections = memo(AnimatedConnectionsBase);
