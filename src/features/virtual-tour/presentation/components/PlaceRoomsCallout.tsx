import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import type { TourRoom } from '../../domain/tourRooms';

interface PlaceRoomsCalloutProps {
  rooms: readonly TourRoom[];
  /** There is a floor plan to put the rooms on. */
  hasPlan: boolean;
  /** Where to add the plan, shown while there is none. */
  needsPlan: string;
  disabled?: boolean;
  onStart: () => void;
}

/** The way to putting the rooms on the floor plan. The page around it brings the placer itself. */
export const PlaceRoomsCallout: React.FC<PlaceRoomsCalloutProps> = ({ rooms, hasPlan, needsPlan, disabled, onStart }) => {
  const { t } = useTranslation('virtualTour');
  const placed = rooms.filter((r) => r.spot).length;
  return (
    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3">
      <p className="text-sm font-semibold text-slate-800">{t('editor.placeTitle', 'Let visitors walk from room to room')}</p>
      <p className="mt-0.5 text-xs text-slate-600">
        {hasPlan
          ? t('editor.placeHelp', 'Put each picture where the camera stood, and aim it to where the middle of the picture looks. Visitors then see the plan in the corner and the way to the other rooms.')
          : needsPlan}
      </p>
      {hasPlan && (
        <button type="button" onClick={onStart} disabled={disabled} className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 sm:w-auto">
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {t('editor.place', { placed, total: rooms.length, defaultValue: 'Rooms on the plan: {{placed}} of {{total}}' })}
        </button>
      )}
    </div>
  );
};
