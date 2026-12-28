import React, { useState } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Map as MapIcon, X } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { cn } from '@/src/lib/utils';
import { horizontalFov, type Look } from '../../domain/sphere';
import type { TourRoom } from '../../domain/tourRooms';

interface TourPlanProps {
  url: string;
  /** Which floor it is, when the home has several. */
  label?: string;
  /** Width ÷ height; unknown until the plan has loaded. */
  ratio?: number;
  onRatio: (ratio: number) => void;
  /** The rooms placed on this plan. */
  rooms: readonly TourRoom[];
  names: ReadonlyMap<string, string>;
  currentId: string;
  look: MotionValue<Look>;
  size: { width: number; height: number };
  onEnter: (roomId: string) => void;
}

/** What the visitor sees, as a cone of light on the plan. */
const Cone: React.FC<Pick<TourPlanProps, 'look' | 'size'>> = ({ look, size }) => {
  const background = useTransform(look, (now) => {
    const wide = horizontalFov(now.fov, size.width || 1, size.height || 1);
    return `conic-gradient(from ${now.heading - wide / 2}deg, rgb(37 99 235 / 0.55) ${wide}deg, transparent ${wide}deg)`;
  });
  return (
    <motion.span
      aria-hidden="true"
      data-testid="view-cone"
      className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full [mask-image:radial-gradient(circle,#000_20%,transparent_70%)]"
      style={{ background }}
    />
  );
};

/**
 * The home's floor plan in the corner of the tour: a dot for each room
 * (tap one to go there), and on the current one the direction being looked
 * in. It can be put away, which on a phone leaves more of the room to see.
 */
export const TourPlan: React.FC<TourPlanProps> = ({ url, label, ratio, onRatio, rooms, names, currentId, look, size, onEnter }) => {
  const { t } = useTranslation('virtualTour');
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-slate-950/70 px-4 text-sm font-medium text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
        <MapIcon className="h-4 w-4" aria-hidden="true" />
        {t('viewer.showPlan', 'Show the plan')}
      </button>
    );
  }
  return (
    <div role="group" aria-label={t('viewer.plan', 'Floor plan')} className="pointer-events-auto relative rounded-2xl bg-white/95 p-2 shadow-xl [--h:9rem] [--w:9rem] sm:[--h:15rem] sm:[--w:15rem] lg:[--h:18rem] lg:[--w:19rem] landscape:[--h:8.5rem] landscape:[--w:12rem]">
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label={t('viewer.hidePlan', 'Hide the plan')}
        className="absolute -left-3 -top-3 z-20 flex h-11 w-11 items-center justify-center focus-visible:outline-none [&:focus-visible>span]:ring-2 [&:focus-visible>span]:ring-sky-500"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white shadow">
          <X className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
      <div className="relative overflow-hidden rounded-lg" style={ratio ? { aspectRatio: String(ratio), width: `min(var(--w), calc(var(--h) * ${ratio}))` } : { width: 'var(--w)', height: 'var(--h)' }}>
        {label && <span className="absolute right-1 top-1 z-10 max-w-[calc(100%-2rem)] truncate rounded-full bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white">{label}</span>}
        {!ratio && <span aria-hidden="true" className="absolute inset-0 animate-shimmer bg-gradient-to-r from-slate-200/80 via-slate-100 to-slate-200/80 bg-[length:200%_100%] motion-reduce:animate-none" />}
        <img
          src={optimizeImageUrl(url, { width: 640 }) || url}
          alt=""
          draggable={false}
          onLoad={(e) => onRatio((e.currentTarget.naturalWidth || 1) / (e.currentTarget.naturalHeight || 1))}
          onError={() => setOpen(false)}
          className={cn('absolute inset-0 h-full w-full', !ratio && 'opacity-0')}
        />
        {ratio &&
          rooms.map((r) => {
            const here = r.id === currentId;
            return (
              <span key={r.id} className={cn('absolute', here && 'z-10')} style={{ left: `${r.spot!.x}%`, top: `${r.spot!.y}%` }}>
                {here && <Cone look={look} size={size} />}
                <button
                  type="button"
                  onClick={() => onEnter(r.id)}
                  aria-current={here ? 'location' : undefined}
                  aria-label={names.get(r.id)}
                  title={names.get(r.id)}
                  className="group absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-none"
                >
                  <span className={cn('block rounded-full border-2 border-white shadow group-focus-visible:ring-2 group-focus-visible:ring-sky-500', here ? 'h-4 w-4 bg-blue-600' : 'h-3.5 w-3.5 bg-slate-500 group-hover:bg-blue-500')} />
                </button>
              </span>
            );
          })}
      </div>
    </div>
  );
};
