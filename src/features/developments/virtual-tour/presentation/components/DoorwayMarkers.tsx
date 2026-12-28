import React, { useLayoutEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Footprints } from 'lucide-react';
import { projectDirection, type Look } from '../../domain/sphere';
import type { Doorway } from '../../domain/walking';

interface DoorwayMarkersProps {
  doorways: Doorway[];
  /** What each room is called, by id. */
  names: ReadonlyMap<string, string>;
  look: MotionValue<Look>;
  size: { width: number; height: number };
  onEnter: (roomId: string) => void;
}

/**
 * The way to the other rooms, marked on the floor of the one being seen. The
 * markers move with the picture without rendering again; those out of sight
 * can't be reached by Tab either (the room list below always can).
 */
export const DoorwayMarkers: React.FC<DoorwayMarkersProps> = ({ doorways, names, look, size, onEnter }) => {
  const { t } = useTranslation('developments');
  const list = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const place = (now: Look) =>
      doorways.forEach((d, i) => {
        const el = list.current?.children[i] as HTMLElement | undefined;
        if (!el) return;
        const at = projectDirection(d.heading, d.pitch, now, size.width, size.height);
        el.style.visibility = at ? 'visible' : 'hidden';
        if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%)`;
      });
    place(look.get());
    return look.on('change', place);
  }, [doorways, look, size.width, size.height]);

  return (
    <div ref={list} className="pointer-events-none absolute inset-0 overflow-hidden">
      {doorways.map((d) => (
        <button
          key={d.roomId}
          type="button"
          onClick={() => onEnter(d.roomId)}
          aria-label={t('explorer.tour.goTo', { room: names.get(d.roomId) ?? '', defaultValue: 'Go to: {{room}}' })}
          className="group pointer-events-auto absolute left-0 top-0 flex min-h-[44px] flex-col items-center gap-1.5 text-white focus-visible:outline-none"
          style={{ visibility: 'hidden' }}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow-lg ring-4 ring-white/35 transition-transform group-hover:scale-110 group-focus-visible:ring-sky-400 motion-reduce:transition-none">
            <Footprints className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="whitespace-nowrap rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-semibold">{names.get(d.roomId)}</span>
        </button>
      ))}
    </div>
  );
};
