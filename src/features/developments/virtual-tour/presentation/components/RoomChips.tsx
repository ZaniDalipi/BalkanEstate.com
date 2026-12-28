import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/src/lib/utils';
import type { TourRoom } from '../../domain/tourRooms';

interface RoomChipsProps {
  rooms: readonly TourRoom[];
  labels: readonly string[];
  currentId: string;
  onEnter: (roomId: string) => void;
}

/** Every room of the tour by name, along the foot of the screen; the current one is kept in sight. */
export const RoomChips: React.FC<RoomChipsProps> = ({ rooms, labels, currentId, onEnter }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    row.current?.querySelector('[aria-current]')?.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [currentId, reduced]);
  if (rooms.length < 2) return null;
  return (
    <nav aria-label={t('explorer.tour.rooms', 'Rooms')} className="pointer-events-auto max-w-full">
      <ul ref={row} className="scrollbar-hide mx-auto flex w-fit max-w-full gap-1.5 overflow-x-auto rounded-full bg-slate-950/65 p-1.5 ring-1 ring-white/15 backdrop-blur-md">
        {rooms.map((r, i) => (
          <li key={r.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onEnter(r.id)}
              aria-current={r.id === currentId ? 'true' : undefined}
              className={cn(
                'min-h-[44px] whitespace-nowrap rounded-full px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white landscape:min-h-[36px]',
                r.id === currentId ? 'bg-white text-slate-900' : 'text-white hover:bg-white/15'
              )}
            >
              {labels[i]}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};
