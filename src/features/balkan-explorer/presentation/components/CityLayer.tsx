import React from 'react';
import { motion } from 'framer-motion';
import type { CityNode } from '../../domain/explorerCities';

interface Props {
  nodes: readonly CityNode[];
  links: ReadonlyArray<{ id: string; d: string }>;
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
 * The selected country's cities: dots you can hover and press, with curves
 * running from city to city down the country (north to south). Cities with
 * listings are filled and named; the others appear on hover. Pressing a city
 * fills the search's city field, which stays the keyboard route to the same.
 */
export const CityLayer: React.FC<Props> = ({ nodes, links, selectedCity, hoveredCity, travelling, reduceMotion, k, onHover, onSelect }) => {
  const hovered = nodes.find((n) => n.name === hoveredCity);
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
    {nodes.map((n, index) => {
      const active = n.name === selectedCity || n.name === hoveredCity;
      const showName = n.listings > 0 && n.name !== hoveredCity;
      return (
        <g key={n.name} transform={`translate(${n.point.x} ${n.point.y})`} style={{ cursor: 'pointer' }}
          onPointerEnter={(e) => { if (e.pointerType !== 'touch') onHover(n.name); }} onPointerLeave={() => onHover(null)}
          onClick={(e) => { e.stopPropagation(); onSelect(n.name); }}>
          <circle r={14 * k} fill="transparent" />
          <circle className={reduceMotion ? undefined : 'bx-pop'} style={{ animationDelay: `${Math.min(index, 20) * 40}ms` }} r={(active ? 4.6 : n.listings > 0 ? 3.4 : 2.2) * k} fill={n.listings > 0 || active ? 'var(--bx-marker)' : 'var(--bx-surface-strong)'}
            stroke={n.listings > 0 || active ? 'white' : 'var(--bx-outline)'} strokeWidth={1.2 * k} />
          {showName && (
            <text x={8 * k} y={4 * k} fontSize={9 * k} fontWeight={600} fill="var(--bx-ink)" stroke="var(--bx-surface-strong)" strokeWidth={3 * k} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none">
              {n.name}
            </text>
          )}
        </g>
      );
    })}
    {hovered && (
      <text x={hovered.point.x + 9 * k} y={hovered.point.y + 4.5 * k} fontSize={13 * k} fontWeight={700} fill="var(--bx-ink)" stroke="var(--bx-surface-strong)"
        strokeWidth={4.5 * k} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none" aria-hidden="true">
        {hovered.name}
      </text>
    )}
  </g>
  );
};
