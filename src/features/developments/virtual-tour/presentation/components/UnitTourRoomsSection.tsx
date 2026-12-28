import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus } from 'lucide-react';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { cn } from '@/src/lib/utils';
import { usePlacePhotosFlow } from '../../../components/dashboard/inventory/usePlacePhotosFlow';
import { Shimmer } from '../../../components/shared/Shimmer';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import type { DashboardUnit } from '../../../types';
import { PANORAMA_TYPES } from '../../domain/panoramaFile';
import { MAX_TOUR_ROOMS, type TourRoom } from '../../domain/tourRooms';
import { useRoomLabels } from '../hooks/useRoomLabels';
import { useRoomUpload } from '../hooks/useRoomUpload';
import { useTourRooms } from '../hooks/useTourRooms';
import { RoomPlacer } from './RoomPlacer';
import { TourRoomRow } from './TourRoomRow';

interface UnitTourRoomsSectionProps {
  developmentId: string;
  unitId: string;
  rooms: TourRoom[];
  /** `media.upload` */
  canUpload: boolean;
  /** `unit.manage` */
  canRemove: boolean;
  onUnit: (unit: DashboardUnit) => void;
  /** Present once the unit has a floor plan; resolves its address (uploading a picked one first). */
  preparePlan?: () => Promise<string | null>;
}

/**
 * "360° rooms" of a unit: upload one panorama per room, say which room it is,
 * put them in walking order and on the floor plan. Every change is saved at once.
 */
export const UnitTourRoomsSection: React.FC<UnitTourRoomsSectionProps> = ({ developmentId, unitId, rooms, canUpload, canRemove, onUnit, preparePlan }) => {
  const { t } = useTranslation('developments');
  const id = useId();
  const apiText = useApiErrorText();
  const { confirm } = useConfirmation();
  const labels = useRoomLabels(rooms);
  const { add, save, remove, saving, removing } = useTourRooms(developmentId, unitId, onUnit);
  const { progress, problems, upload } = useRoomUpload(rooms.length, add);
  const [error, setError] = useState<string | null>(null);
  const placing = usePlacePhotosFlow({ photoCount: rooms.length, preparePlan: preparePlan ?? (async () => null), pickPhotos: () => undefined, onError: (err) => setError(apiText.text(err)) });
  const busy = saving || removing || !!progress;
  const full = rooms.length >= MAX_TOUR_ROOMS;

  const run = (action: () => Promise<unknown>) => {
    setError(null);
    return action().catch((err: unknown) => setError(apiText.text(err)));
  };
  const change = (index: number, patch: Partial<TourRoom>) => void run(() => save(rooms.map((r, i) => (i === index ? { ...r, ...patch } : r))));
  const move = (index: number, step: -1 | 1) => {
    const next = [...rooms];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    void run(() => save(next));
  };
  const askRemove = async (room: TourRoom, label: string) => {
    const ok = await confirm({
      title: t('inventory.tourRooms.removeTitle', 'Remove this room?'),
      message: t('inventory.tourRooms.removeMessage', { room: label, defaultValue: '“{{room}}” is taken out of the 360° tour and its picture is deleted.' }),
      confirmLabel: t('inventory.tourRooms.removeConfirm', 'Remove room'),
      cancelLabel: t('wizard.cancel', 'Cancel'),
      type: 'danger',
    });
    if (ok) await run(() => remove(room.id));
  };

  return (
    <section aria-labelledby={`${id}-heading`} aria-busy={busy} className="rounded-xl border border-slate-200 p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${id}-heading`} className="text-sm font-semibold text-slate-900">{t('inventory.tourRooms.title', '360° rooms')}</h3>
        <p className="text-xs text-slate-500">{t('inventory.tourRooms.count', { n: rooms.length, max: MAX_TOUR_ROOMS, defaultValue: '{{n}} of {{max}}' })}</p>
      </div>
      <p className="mb-3 text-xs leading-relaxed text-slate-500">
        {t('inventory.tourRooms.help', 'Upload one 360° picture per room, from a 360° camera, a phone app or a rendering (twice as wide as high). Buyers walk through the apartment on this site. You can use a tour link, these pictures, or both.')}
      </p>
      <ul className={cn('space-y-2', saving && 'opacity-70')}>
        {rooms.map((r, i) => (
          <TourRoomRow
            key={r.id}
            room={r}
            label={labels[i]}
            first={i === 0}
            last={i === rooms.length - 1}
            canEdit={canUpload}
            canRemove={canRemove}
            disabled={busy}
            onChange={(patch) => change(i, patch)}
            onMove={(step) => move(i, step)}
            onRemove={() => void askRemove(r, labels[i])}
          />
        ))}
        {progress && (
          <li>
            <Shimmer className="h-[4.5rem] w-full rounded-xl" />
          </li>
        )}
      </ul>
      {canUpload && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className={cn('inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary hover:bg-slate-50', (busy || full) && 'pointer-events-none opacity-50')}>
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {t('inventory.tourRooms.add', 'Add 360° pictures')}
            <input
              type="file"
              multiple
              accept={PANORAMA_TYPES.join(',')}
              disabled={busy || full}
              className="sr-only"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = '';
                if (files.length) void upload(files);
              }}
            />
          </label>
          {progress && <span role="status" className="text-sm text-slate-600">{t('inventory.tourRooms.uploading', { ...progress, defaultValue: 'Uploading {{at}} of {{of}}…' })}</span>}
        </div>
      )}
      {[...problems, ...(error ? [error] : [])].map((text) => (
        <p key={text} role="alert" className="mt-2 text-sm text-red-600">{text}</p>
      ))}
      {canUpload && rooms.length > 0 && (
        <RoomPlacer
          rooms={rooms}
          planUrl={placing.planUrl}
          hasPlan={!!preparePlan}
          disabled={busy}
          busy={placing.preparing || saving}
          onStart={() => void placing.start()}
          onClose={placing.close}
          onSave={(spots) => void run(() => save(rooms.map((r, i) => ({ ...r, spot: spots[i] }))))}
        />
      )}
    </section>
  );
};
