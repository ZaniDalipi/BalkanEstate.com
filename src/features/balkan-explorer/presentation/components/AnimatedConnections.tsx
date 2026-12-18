import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { COVERAGE_LINKS } from '../../domain/explorerCountries';
import { arcPath, type Point } from '../../domain/mapProjection';

interface Props {
  anchors: Readonly<Record<string, Point>>;
  /** ISO code of the selected country: its links light up, the rest recede. */
  focusCode: string | null;
  drawn: boolean;
  /** False while the section is off screen or motion is reduced: the particles are not drawn. */
  travelling: boolean;
  reduceMotion: boolean;
}

/**
 * Coverage links between countries (not routes, not activity). Each curve is
 * drawn progressively, then a small light travels along it. The particles are
 * SMIL `animateMotion`: they run on the compositor with no JS per frame and
 * are not rendered at all when paused or when motion is reduced.
 */
const AnimatedConnectionsBase: React.FC<Props> = ({ anchors, focusCode, drawn, travelling, reduceMotion }) => {
  const links = useMemo(() => COVERAGE_LINKS.flatMap(([a, b], i) => {
    const from = anchors[a];
    const to = anchors[b];
    return from && to ? [{ id: `${a}-${b}`, a, b, d: arcPath(from, to, i % 2 ? 0.2 : -0.2), delay: 0.9 + i * 0.12 }] : [];
  }), [anchors]);

  return (
    <g fill="none" pointerEvents="none" aria-hidden="true">
      <defs>
        <linearGradient id="bx-link" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--bx-link-a)" /><stop offset="1" stopColor="var(--bx-link-b)" />
        </linearGradient>
      </defs>
      {links.map((l) => {
        const lit = focusCode ? l.a === focusCode || l.b === focusCode : true;
        return (
          <g key={l.id} style={{ opacity: lit ? 1 : 0.18, transition: 'opacity 300ms ease' }}>
            <motion.path
              d={l.d} stroke="url(#bx-link)" strokeWidth={lit && focusCode ? 2.4 : 1.6} strokeLinecap="round"
              initial={{ pathLength: reduceMotion ? 1 : 0, opacity: reduceMotion ? 1 : 0 }}
              animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : l.delay, ease: 'easeInOut' }}
            />
            {travelling && drawn && lit && (
              <circle r={focusCode ? 3.6 : 3} fill="var(--bx-particle)">
                <animateMotion dur={`${4 + (l.id.length % 3)}s`} begin={`${l.delay + 0.9}s`} repeatCount="indefinite" path={l.d} />
              </circle>
            )}
          </g>
        );
      })}
    </g>
  );
};

export const AnimatedConnections = memo(AnimatedConnectionsBase);
