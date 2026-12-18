import React, { forwardRef } from 'react';
import type { CityNode } from '../../domain/explorerCities';

interface Props {
  node: CityNode;
  index: number;
  /** Chosen, hovered or focused: drawn larger. */
  active: boolean;
  /** Has keyboard focus: a ring is drawn around it. */
  focused: boolean;
  /** The one city in the group that Tab lands on (roving tabindex). */
  tabbable: boolean;
  /** Its small name is drawn (listed cities, unless the big hover name is showing). */
  showName: boolean;
  label: string;
  reduceMotion: boolean;
  k: number;
  onHover: (name: string | null) => void;
  onSelect: (name: string) => void;
  onFocus: (index: number) => void;
  onBlur: () => void;
  onKeyDown: (event: React.KeyboardEvent<SVGGElement>, index: number) => void;
}

/** One city on the map: a dot you can hover, press, or reach with the keyboard. */
export const CityDot = forwardRef<SVGGElement, Props>(({
  node: n, index, active, focused, tabbable, showName, label, reduceMotion, k, onHover, onSelect, onFocus, onBlur, onKeyDown,
}, ref) => {
  const listed = n.listings > 0;
  return (
    <g
      ref={ref} transform={`translate(${n.point.x} ${n.point.y})`} style={{ cursor: 'pointer', outline: 'none', pointerEvents: 'all' }}
      role="button" tabIndex={tabbable ? 0 : -1} aria-label={label}
      onPointerEnter={(e) => { if (e.pointerType !== 'touch') onHover(n.name); }} onPointerLeave={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onSelect(n.name); }}
      onFocus={() => onFocus(index)} onBlur={onBlur} onKeyDown={(e) => onKeyDown(e, index)}
    >
      <circle r={14 * k} fill="transparent" />
      {focused && <circle r={8 * k} fill="none" stroke="var(--bx-focus)" strokeWidth={2 * k} />}
      <circle
        className={reduceMotion ? undefined : 'bx-pop'} style={{ animationDelay: `${Math.min(index, 20) * 40}ms` }}
        r={(active ? 4.6 : listed ? 3.4 : 2.2) * k} fill={listed || active ? 'var(--bx-marker)' : 'var(--bx-surface-strong)'}
        stroke={listed || active ? 'white' : 'var(--bx-outline)'} strokeWidth={1.2 * k}
      />
      {showName && (
        <text x={8 * k} y={4 * k} fontSize={9 * k} fontWeight={600} fill="var(--bx-ink)" stroke="var(--bx-surface-strong)" strokeWidth={3 * k} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none" aria-hidden="true">
          {n.name}
        </text>
      )}
    </g>
  );
});
CityDot.displayName = 'CityDot';
