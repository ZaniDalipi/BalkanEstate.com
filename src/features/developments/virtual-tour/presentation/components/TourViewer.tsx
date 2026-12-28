import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useFocusTrap } from '../../../components/public/explorer/drawer/useFocusTrap';
import { useElementSize } from '../../../components/public/explorer/immersive/useElementSize';
import { useEscapeLayer } from '../../../components/public/explorer/useEscapeLayer';
import { DEFAULT_FOV, type Look } from '../../domain/sphere';
import type { TourRoom } from '../../domain/tourRooms';
import { doorways } from '../../domain/walking';
import { useLookControls } from '../hooks/useLookControls';
import { usePanorama } from '../hooks/usePanorama';
import { useRoomLabels } from '../hooks/useRoomLabels';
import { DoorwayMarkers } from './DoorwayMarkers';
import { FlatPanorama } from './FlatPanorama';
import { RoomChips } from './RoomChips';
import { TourPlan } from './TourPlan';
import { TourStatus } from './TourStatus';

export interface TourViewerProps {
  rooms: TourRoom[];
  /** "Apartment A12 · 64 m²". */
  title: string;
  /** The apartment's own floor plan, which the rooms are placed on. */
  planUrl?: string;
  /** The room to start in; the first one when it is unknown. */
  startRoomId?: string;
  onClose: () => void;
}

const ROUND = 'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * The 360° tour, filling the screen: drag to look around, walk to the rooms
 * marked in the picture, or pick one from the list or on the floor plan,
 * which shows where one stands and looks. Above the apartment details (z 4500).
 */
const TourViewer: React.FC<TourViewerProps> = ({ rooms, title, planUrl, startRoomId, onClose }) => {
  const { t } = useTranslation('developments');
  const dialog = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, size] = useElementSize<HTMLDivElement>();
  const [roomId, setRoomId] = useState(startRoomId);
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const look = useMotionValue<Look>({ heading: 0, pitch: 0, fov: DEFAULT_FOV });
  const { state, shownId, retry } = usePanorama(canvas, room, look, size);
  const controls = useLookControls(look, stage, size);
  const [ratio, setRatio] = useState<number>();
  const labels = useRoomLabels(rooms);
  const names = useMemo(() => new Map(rooms.map((r, i) => [r.id, labels[i]])), [rooms, labels]);
  const name = names.get(room.id) ?? '';
  // Marked for the room on screen, which while the next one loads is still the one being left.
  const seen = rooms.find((r) => r.id === shownId);
  const doors = useMemo(() => (seen && ratio ? doorways(rooms, seen, ratio) : []), [rooms, seen, ratio]);
  const showPlan = !!planUrl && rooms.some((r) => r.spot);

  const trapKeys = useFocusTrap(dialog);
  useEscapeLayer(dialog, onClose);
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={`${t('explorer.tour.label', '360° tour')}: ${title}`} tabIndex={-1} onKeyDown={trapKeys} className="fixed inset-0 overflow-hidden bg-slate-950 outline-none" style={{ zIndex: 5000 }} data-testid="tour-viewer">
      <div
        ref={stage}
        {...controls.bind}
        role="application"
        tabIndex={0}
        data-autofocus
        aria-label={t('explorer.tour.look', { room: name, defaultValue: '{{room}}. Drag, or use the arrow keys, to look around.' })}
        className="absolute inset-0 cursor-grab touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 active:cursor-grabbing"
      >
        <canvas ref={canvas} className="h-full w-full" />
      </div>
      {state === 'flat' ? <FlatPanorama url={room.url} name={name} /> : <DoorwayMarkers doorways={doors} names={names} look={look} size={size} onEnter={setRoomId} />}
      <TourStatus state={state} seen={!!seen} room={name} onRetry={retry} />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-3 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-[calc(var(--floating-search-top-pad,8px)+4px)] text-white sm:px-5">
        <button type="button" onClick={onClose} className="pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-slate-950/70 px-4 text-sm font-medium hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('explorer.tour.back', 'Back')}
        </button>
        <p className="min-w-0 truncate text-sm font-semibold sm:text-base">{title}</p>
      </header>

      {state !== 'flat' && (
        <div className="pointer-events-none absolute right-3 top-1/3 flex flex-col gap-2 sm:right-5 landscape:top-16">
          <button type="button" onClick={() => controls.zoom(1)} className={ROUND} aria-label={t('explorer.zoomIn', 'Zoom in')}>
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => controls.zoom(-1)} className={ROUND} aria-label={t('explorer.zoomOut', 'Zoom out')}>
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/60 to-transparent px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-10 sm:px-5 landscape:gap-2">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 text-white" aria-live="polite">
            <p className="text-2xl font-semibold drop-shadow sm:text-3xl">{name}</p>
            {state === 'ready' && !controls.moved && <p className="mt-1 text-sm text-white/85">{t('explorer.tour.hint', 'Drag to look around')}</p>}
          </div>
          {showPlan && <TourPlan url={planUrl} ratio={ratio} onRatio={setRatio} rooms={rooms} names={names} currentId={(seen ?? room).id} look={look} size={size} onEnter={setRoomId} />}
        </div>
        <RoomChips rooms={rooms} labels={labels} currentId={room.id} onEnter={setRoomId} />
      </footer>
    </div>,
    document.body
  );
};

export default TourViewer;
