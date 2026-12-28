import React from 'react';
import { useTranslation } from 'react-i18next';
import { Rotate3d } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import type { TourRoom } from '../../domain/tourRooms';
import { useRoomLabels } from '../hooks/useRoomLabels';

interface TourCardProps {
  rooms: TourRoom[];
  /** Open the tour, in this room or from the first. */
  onOpen: (roomId?: string) => void;
}

const RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2';

/** The way into an apartment's own 360° tour: its first room as the cover, and each room to start in. */
export const TourCard: React.FC<TourCardProps> = ({ rooms, onOpen }) => {
  const { t } = useTranslation('developments');
  const labels = useRoomLabels(rooms);
  return (
    <section aria-label={t('explorer.tour.label', '360° tour')} className="space-y-3">
      <button type="button" onClick={() => onOpen()} className={`group relative block w-full overflow-hidden rounded-[22px] bg-slate-200 text-left ${RING}`}>
        <img src={optimizeImageUrl(rooms[0].url, { width: 640 }) || rooms[0].url} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
        <span className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
        <span className="absolute inset-x-4 bottom-3 flex items-center gap-2 text-sm font-semibold text-white">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600">
            <Rotate3d className="h-5 w-5" aria-hidden="true" />
          </span>
          {t('explorer.tour.open', 'Open the 360° tour')}
          <span className="ml-auto text-xs font-medium text-white/85">{t('explorer.tour.roomCount', { n: rooms.length, defaultValue: 'Rooms: {{n}}' })}</span>
        </span>
      </button>
      {rooms.length > 1 && (
        <ul aria-label={t('explorer.tour.rooms', 'Rooms')} className="scrollbar-hide flex gap-2 overflow-x-auto p-0.5">
          {rooms.map((r, i) => (
            <li key={r.id} className="shrink-0">
              <button type="button" onClick={() => onOpen(r.id)} className={`w-24 rounded-xl text-left ${RING}`}>
                <img src={optimizeImageUrl(r.url, { width: 320 }) || r.url} alt="" loading="lazy" className="h-16 w-full rounded-xl bg-slate-200 object-cover" />
                <span className="mt-1 block truncate text-xs font-medium text-slate-700">{labels[i]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
