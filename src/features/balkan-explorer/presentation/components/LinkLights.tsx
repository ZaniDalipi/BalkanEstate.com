import React, { memo } from 'react';
import { arcsWithLights, type CoverageArc } from '../../domain/coverageArcs';

interface Props {
  arcs: readonly CoverageArc[];
  focusCode: string | null;
  /** The chosen country's city-to-city curves: the first few carry a smaller light too. */
  cityLinks?: ReadonlyArray<{ id: string; d: string }>;
  /** The camera's zoom (view width / map width): keeps the lights the same size on screen. */
  k: number;
}

/**
 * The lights that shoot along the coverage links: a short lit dash per link,
 * moved by a CSS animation (`.bx-streak`). Rendered only while the section is
 * on screen, awake and motion is allowed (the caller decides), and in an SVG
 * of its own, so each animation frame repaints a handful of dashes rather
 * than the whole map.
 */
/** City curves that carry a light: a few are enough to show the country is alive. */
const CITY_LIGHTS = 3;

const LinkLightsBase: React.FC<Props> = ({ arcs, focusCode, cityLinks = [], k }) => (
  <g fill="none" pointerEvents="none" aria-hidden="true">
    {arcsWithLights(arcs, focusCode).map((l) => (
      <path
        key={l.id} className="bx-streak" d={l.d} pathLength={1} stroke="var(--bx-particle)" strokeWidth={(focusCode ? 3.4 : 2.6) * k}
        strokeLinecap="round" strokeDasharray="0.1 0.9" opacity={0.85}
        style={{ animationDuration: `${3 + (l.id.length % 3)}s`, animationDelay: `${l.delay + 0.9}s` }}
      />
    ))}
    {cityLinks.slice(0, CITY_LIGHTS).map((l, i) => (
      <path
        key={l.id} className="bx-streak" d={l.d} pathLength={1} stroke="var(--bx-particle)" strokeWidth={2 * k}
        strokeLinecap="round" strokeDasharray="0.06 0.94" opacity={0.9}
        style={{ animationDuration: '3.5s', animationDelay: `${0.8 + i * 0.12}s` }}
      />
    ))}
  </g>
);

export const LinkLights = memo(LinkLightsBase);
