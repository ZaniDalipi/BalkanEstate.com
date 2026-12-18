import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { CityNode } from '../../domain/explorerCities';
import { rovingIndex } from '../../domain/rovingIndex';
import { CityDot } from './CityDot';

interface Props {
  nodes: readonly CityNode[];
  links: ReadonlyArray<{ id: string; d: string }>;
  country: string;
  selectedCity: string;
  hoveredCity: string | null;
  travelling: boolean;
  reduceMotion: boolean;
  /** Map units per screen unit: sizes are multiplied by it so dots and names stay the same size on screen as the map zooms. */
  k: number;
  onHover: (name: string | null) => void;
  onSelect: (name: string) => void;
}

/**
 * The selected country's cities: dots you can hover, press or reach by
 * keyboard (one Tab stop, arrow keys move north and south, Enter asks to
 * search there), with curves running from city to city down the country.
 * Cities with listings are filled and named; the others are named on hover
 * or focus.
 */
export const CityLayer: React.FC<Props> = ({ nodes, links, country, selectedCity, hoveredCity, travelling, reduceMotion, k, onHover, onSelect }) => {
  const { t } = useTranslation('home');
  const [tabAt, setTabAt] = useState(0);
  const [focusedAt, setFocusedAt] = useState<number | null>(null);
  const refs = useRef<Array<SVGGElement | null>>([]);
  const hovered = nodes.find((n) => n.name === hoveredCity);

  const onFocus = useCallback((i: number) => { setTabAt(i); setFocusedAt(i); onHover(nodes[i]?.name ?? null); }, [nodes, onHover]);
  const onBlur = useCallback(() => { setFocusedAt(null); onHover(null); }, [onHover]);
  const onKeyDown = useCallback((e: React.KeyboardEvent<SVGGElement>, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(nodes[i].name); return; }
    const next = rovingIndex(e.key, i, nodes.length);
    if (next === null) return;
    e.preventDefault();
    setTabAt(next);
    refs.current[next]?.focus();
  }, [nodes, onSelect]);

  return (
    <g>
      <g fill="none" pointerEvents="none" aria-hidden="true">
        {links.map((l, i) => (
          <g key={l.id}>
            <motion.path
              d={l.d} stroke="var(--bx-link-b)" strokeWidth={1.4 * k} strokeLinecap="round" strokeDasharray={`${k} ${5 * k}`}
              initial={{ pathLength: reduceMotion ? 1 : 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.9 }}
              transition={{ duration: reduceMotion ? 0 : 0.8, delay: reduceMotion ? 0 : 0.2 + i * 0.12 }}
            />
            {travelling && i < 3 && (
              <circle r={1.8 * k} fill="var(--bx-particle)">
                <animateMotion dur="3.5s" begin={`${0.8 + i * 0.12}s`} repeatCount="indefinite" path={l.d} />
              </circle>
            )}
          </g>
        ))}
      </g>
      <g role="group" aria-label={t('explorer.citiesIn', 'Cities in {{country}}', { country })}>
        {nodes.map((n, i) => (
          <CityDot
            key={n.name} ref={(el) => { refs.current[i] = el; }} node={n} index={i}
            active={n.name === selectedCity || n.name === hoveredCity} focused={focusedAt === i} tabbable={i === Math.min(tabAt, nodes.length - 1)}
            showName={n.listings > 0 && n.name !== hoveredCity} reduceMotion={reduceMotion} k={k}
            label={n.listings > 0 ? t('explorer.cityButton', '{{city}}, properties: {{count}}', { city: n.name, count: n.listings }) : n.name}
            onHover={onHover} onSelect={onSelect} onFocus={onFocus} onBlur={onBlur} onKeyDown={onKeyDown}
          />
        ))}
      </g>
      {hovered && (
        <text x={hovered.point.x + 9 * k} y={hovered.point.y + 4.5 * k} fontSize={13 * k} fontWeight={700} fill="var(--bx-ink)" stroke="var(--bx-surface-strong)"
          strokeWidth={4.5 * k} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none" aria-hidden="true">
          {hovered.name}
        </text>
      )}
    </g>
  );
};
