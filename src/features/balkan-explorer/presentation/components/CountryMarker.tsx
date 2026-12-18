import React from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import type { ExplorerCountry, ExplorerStats } from '../../domain/explorerTypes';
import type { Point } from '../../domain/mapProjection';
import { CountryCount } from './CountryCount';

interface Props {
  country: ExplorerCountry;
  name: string;
  anchor: Point;
  view: { x: MotionValue<number>; y: MotionValue<number>; w: MotionValue<number>; h: MotionValue<number> };
  stats: ExplorerStats;
  selected: boolean;
  hovered: boolean;
  index: number;
  revealed: boolean;
  /** Pulse ring: only the active marker, only while on screen, never with reduced motion. */
  pulse: boolean;
  reduceMotion: boolean;
  tooltipLabel: string;
  onHover: (key: string | null) => void;
  onSelect: (key: string) => void;
}

/**
 * A country's marker: an HTML button laid over the map at the anchor, so it
 * keeps its size while the map zooms and has a 44px target. It is a pointer
 * convenience: the country list is the one control keyboard and screen-reader
 * users meet (so the ten countries are not announced twice, nor tabbed through
 * twice). On phones the marker is a little smaller (36px) so neighbouring
 * markers on a 320px screen overlap as little as possible; they are tappable
 * there too, and so is the land itself.
 */
export const CountryMarker: React.FC<Props> = ({
  country, name, anchor, view, stats, selected, hovered, index, revealed, pulse, reduceMotion, tooltipLabel, onHover, onSelect,
}) => {
  const left = useTransform([view.x, view.w], ([x, w]: number[]) => `${((anchor.x - x) / w) * 100}%`);
  const top = useTransform([view.y, view.h], ([y, h]: number[]) => `${((anchor.y - y) / h) * 100}%`);
  const active = selected || hovered;
  return (
    <motion.div
      style={{ left, top }}
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      initial={{ scale: reduceMotion ? 1 : 0, opacity: reduceMotion ? 1 : 0 }}
      animate={{ scale: revealed ? 1 : 0, opacity: revealed ? 1 : 0 }}
      transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 18, delay: 0.55 + index * 0.06 }}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        aria-pressed={selected}
        aria-label={name}
        onClick={() => onSelect(country.key)}
        onPointerEnter={(e) => { if (e.pointerType !== 'touch') onHover(country.key); }}
        onPointerLeave={() => onHover(null)}
        className="group relative grid h-9 w-9 place-items-center rounded-full outline-none sm:h-11 sm:w-11 focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]"
      >
        {pulse && (
          <motion.span
            aria-hidden="true" className="absolute h-4 w-4 rounded-full bg-[var(--bx-marker)]"
            animate={{ scale: [1, 2.8], opacity: [0.45, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
        <motion.span
          aria-hidden="true"
          animate={{ scale: active ? 1.35 : 1 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          className={`relative h-3.5 w-3.5 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(2,82,205,0.45)] ${selected ? 'bg-[var(--bx-marker-active)]' : 'bg-[var(--bx-marker)]'}`}
        />
        <span
          aria-hidden="true"
          className={`absolute -top-1 left-1/2 -translate-x-1/2 text-[12px] leading-none drop-shadow transition-opacity sm:text-[15px] ${active ? 'opacity-100' : 'opacity-90'}`}
        >
          {country.flag}
        </span>
      </button>
      {hovered && !selected && (
        <div
          role="presentation"
          className="pointer-events-none absolute left-1/2 top-full z-20 mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-xl border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] px-3 py-2 text-xs shadow-lg backdrop-blur-md"
        >
          <span className="font-semibold text-[var(--bx-ink)]">{country.flag} {name}</span>
          <span className="ml-2 text-[var(--bx-ink-soft)]">{tooltipLabel}: <CountryCount stats={stats} code={country.code} className="font-semibold text-[var(--bx-ink)]" /></span>
        </div>
      )}
    </motion.div>
  );
};
