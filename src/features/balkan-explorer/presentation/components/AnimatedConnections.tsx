import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { COVERAGE_LINKS } from '../../domain/explorerCountries';
import { MAP_HEIGHT, MAP_WIDTH, arcPath, type Point } from '../../domain/mapProjection';

interface Props {
  anchors: Readonly<Record<string, Point>>;
  /** ISO code of the selected country: its links light up, the rest recede. */
  focusCode: string | null;
  /** A country is chosen (the map is zoomed in on it): the other links all but disappear. */
  zoomed: boolean;
  drawn: boolean;
  /** False while the section is off screen or motion is reduced: the particles are not drawn. */
  travelling: boolean;
  reduceMotion: boolean;
  /** The camera's zoom (view width / map width): keeps line widths and lights the same size on screen. */
  k: number;
}

/** Launch-style arcs: every curve leans toward the middle of the map, so the links rise inward like trajectories. */
function leaningArc(from: Point, to: Point, bow: number): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const mx = (from.x + to.x) / 2 - MAP_WIDTH / 2;
  const my = (from.y + to.y) / 2 - MAP_HEIGHT / 2;
  // The control point is offset by (-dy, dx) * bow: pick the sign that moves it toward the centre.
  const toward = -(-dy * mx + dx * my) >= 0 ? 1 : -1;
  return arcPath(from, to, Math.abs(bow) * toward);
}

/**
 * Coverage links between countries (not routes, not activity). Each curve is
 * drawn progressively, then a small light travels along it. The particles are
 * SMIL `animateMotion`: they run on the compositor with no JS per frame and
 * are not rendered at all when paused or when motion is reduced.
 */
const AnimatedConnectionsBase: React.FC<Props> = ({ anchors, focusCode, zoomed, drawn, travelling, reduceMotion, k }) => {
  const links = useMemo(() => COVERAGE_LINKS.flatMap(([a, b], i) => {
    const from = anchors[a];
    const to = anchors[b];
    return from && to ? [{ id: `${a}-${b}`, a, b, d: leaningArc(from, to, 0.3), delay: 0.9 + i * 0.12 }] : [];
  }), [anchors]);
  // Few lights at a time: the selected country's links, or the first few at rest. Each one is a running animation.
  const MAX_LIGHTS = 5;
  const unlit = zoomed ? 0.05 : 0.18;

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
          <g key={l.id} style={{ opacity: lit ? 1 : unlit, transition: 'opacity 400ms ease' }}>
            <motion.path
              d={l.d} stroke="url(#bx-link)" strokeWidth={(lit && focusCode ? 2.4 : 1.6) * k} strokeLinecap="round"
              initial={{ pathLength: reduceMotion ? 1 : 0, opacity: reduceMotion ? 1 : 0 }}
              animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.9, delay: reduceMotion ? 0 : l.delay, ease: 'easeInOut' }}
            />
            {travelling && drawn && lit && (focusCode || links.indexOf(l) < MAX_LIGHTS) && (
              <>
                {/* The streak: a short lit stretch of the curve that shoots along it. */}
                <path d={l.d} pathLength={1} stroke="var(--bx-particle)" strokeWidth={(focusCode ? 3.4 : 2.6) * k} strokeLinecap="round" strokeDasharray="0.1 0.9" opacity={0.85}>
                  <animate attributeName="stroke-dashoffset" from="0.1" to="-0.9" dur={`${3 + (l.id.length % 3)}s`} begin={`${l.delay + 0.9}s`} repeatCount="indefinite" />
                </path>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
};

export const AnimatedConnections = memo(AnimatedConnectionsBase);
