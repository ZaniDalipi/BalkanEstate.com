import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMotionValue } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import { useElementSize } from '@/src/shared/hooks/useElementSize';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import { useFocusTrap } from '@/src/shared/hooks/useFocusTrap';
import type { FloorplanLevel } from '@/src/shared/types/property.types';
import { DEFAULT_FOV, type Look } from '../../domain/sphere';
import { roomFloor, type TourRoom } from '../../domain/tourRooms';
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
  /** The home's floor plans, which the rooms are placed on, by floor. */
  plans: FloorplanLevel[];
  /** The room to start in; the first one when it is unknown. */
  startRoomId?: string;
  onClose: () => void;
}

const ROUND = 'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/70 text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

/**
 * The 360° tour, filling the screen: drag to look around, walk to the rooms
 * marked in the picture, or pick one from the list or on the floor plan,
 * which shows where one stands and looks. Above the sheets of the pages it opens from (z 4500).
 */
const TourViewer: React.FC<TourViewerProps> = ({ rooms, title, plans, startRoomId, onClose }) => {
  const { t } = useTranslation('virtualTour');
  const dialog = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stage, size] = useElementSize<HTMLDivElement>();
  const [roomId, setRoomId] = useState(startRoomId);
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0];
  const look = useMotionValue<Look>({ heading: 0, pitch: 0, fov: DEFAULT_FOV });
  const { state, shownId, retry } = usePanorama(canvas, room, look, size);
  const controls = useLookControls(look, stage, size);
  /** Width ÷ height of each plan, once it has loaded. */
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const labels = useRoomLabels(rooms);
  const names = useMemo(() => new Map(rooms.map((r, i) => [r.id, labels[i]])), [rooms, labels]);
  const name = names.get(room.id) ?? '';
  // Marked for the room on screen, which while the next one loads is still the one being left.
  const seen = rooms.find((r) => r.id === shownId);
  // The plan of the floor one stands on; a room on no plan leaves the first one up.
  const floor = roomFloor(seen ?? room);
  const plan = plans[floor];
  const ratio = plan && ratios[plan.url];
  const doors = useMemo(() => (seen && ratio ? doorways(rooms, seen, ratio) : []), [rooms, seen, ratio]);
  const onFloor = useMemo(() => rooms.filter((r) => r.spot && roomFloor(r) === floor), [rooms, floor]);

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
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={`${t('viewer.label', '360° tour')}: ${title}`} tabIndex={-1} onKeyDown={trapKeys} className="fixed inset-0 overflow-hidden bg-slate-950 outline-none" style={{ zIndex: 5000 }} data-testid="tour-viewer">
      <div
        ref={stage}
        {...controls.bind}
        role="application"
        tabIndex={0}
        data-autofocus
        aria-label={t('viewer.look', { room: name, defaultValue: '{{room}}. Drag, or use the arrow keys, to look around.' })}
        className="absolute inset-0 cursor-grab touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 active:cursor-grabbing"
      >
        <canvas ref={canvas} className="h-full w-full" />
      </div>
      {state === 'flat' ? <FlatPanorama url={room.url} name={name} /> : <DoorwayMarkers doorways={doors} names={names} look={look} size={size} onEnter={setRoomId} />}
      <TourStatus state={state} seen={!!seen} room={name} onRetry={retry} />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-3 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-[calc(var(--floating-search-top-pad,8px)+4px)] text-white sm:px-5">
        <button type="button" onClick={onClose} className="pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-slate-950/70 px-4 text-sm font-medium hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('viewer.back', 'Back')}
        </button>
        <p className="min-w-0 truncate text-sm font-semibold sm:text-base">{title}</p>
      </header>

      {state !== 'flat' && (
        <div className="pointer-events-none absolute right-3 top-1/3 flex flex-col gap-2 sm:right-5 landscape:top-16">
          <button type="button" onClick={() => controls.zoom(1)} className={ROUND} aria-label={t('viewer.zoomIn', 'Zoom in')}>
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => controls.zoom(-1)} className={ROUND} aria-label={t('viewer.zoomOut', 'Zoom out')}>
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 bg-gradient-to-t from-black/60 to-transparent px-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-10 sm:px-5 landscape:gap-2">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 text-white" aria-live="polite">
            <p className="text-2xl font-semibold drop-shadow sm:text-3xl">{name}</p>
            {state === 'ready' && !controls.moved && <p className="mt-1 text-sm text-white/85">{t('viewer.hint', 'Drag to look around')}</p>}
          </div>
          {plan && onFloor.length > 0 && <TourPlan key={plan.url} url={plan.url} label={plans.length > 1 ? plan.label : undefined} ratio={ratio} onRatio={(r) => setRatios((all) => ({ ...all, [plan.url]: r }))} rooms={onFloor} names={names} currentId={(seen ?? room).id} look={look} size={size} onEnter={setRoomId} />}
        </div>
        <RoomChips rooms={rooms} labels={labels} currentId={room.id} onEnter={setRoomId} />
      </footer>
    </div>,
    document.body
  );
};

export default TourViewer;
