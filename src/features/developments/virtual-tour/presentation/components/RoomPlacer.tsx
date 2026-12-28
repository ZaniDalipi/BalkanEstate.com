import React, { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import type { TourRoom, TourSpot } from '../../domain/tourRooms';

const FloorPlanPhotoPlacer = lazy(() => import('@/src/features/seller/components/FloorPlanPhotoPlacer'));

interface RoomPlacerProps {
  rooms: TourRoom[];
  /** The plan the placer is open on; null = closed. */
  planUrl: string | null;
  /** The unit has a floor plan (saved, or just picked). */
  hasPlan: boolean;
  disabled: boolean;
  /** Uploading the plan, or saving the places. */
  busy: boolean;
  onStart: () => void;
  onClose: () => void;
  onSave: (spots: (TourSpot | undefined)[]) => void;
}

/** Putting the rooms on the unit's floor plan, with the placer the photos use. */
export const RoomPlacer: React.FC<RoomPlacerProps> = ({ rooms, planUrl, hasPlan, disabled, busy, onStart, onClose, onSave }) => {
  const { t } = useTranslation('developments');
  const placed = rooms.filter((r) => r.spot).length;
  return (
    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3">
      <p className="text-sm font-semibold text-slate-800">{t('inventory.tourRooms.placeTitle', 'Let visitors walk from room to room')}</p>
      <p className="mt-0.5 text-xs text-slate-600">
        {hasPlan
          ? t('inventory.tourRooms.placeHelp', 'Put each picture where the camera stood, and aim it to where the middle of the picture looks. Visitors then see the plan in the corner and the way to the other rooms.')
          : t('inventory.tourRooms.needsPlan', 'Add this unit’s floor plan above first, then put the rooms on it.')}
      </p>
      {hasPlan && (
        <button type="button" onClick={onStart} disabled={disabled || busy} className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 sm:w-auto">
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {t('inventory.tourRooms.place', { placed, total: rooms.length, defaultValue: 'Rooms on the plan: {{placed}} of {{total}}' })}
        </button>
      )}
      {planUrl && (
        <Suspense fallback={null}>
          <FloorPlanPhotoPlacer
            floors={[{ url: planUrl, label: t('inventory.floorplan.title', 'Floorplan') }]}
            photos={rooms.map((r) => ({ url: r.url, floorplanSpot: r.spot }))}
            onSave={(spots) => onSave(spots.map((s) => s && { x: s.x, y: s.y, angle: s.angle }))}
            onClose={onClose}
          />
        </Suspense>
      )}
    </div>
  );
};
