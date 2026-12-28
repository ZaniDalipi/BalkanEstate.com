import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TourRoom } from '@/src/features/virtual-tour';
import { PlaceRoomsCallout, TourRoomsEditor } from '@/src/features/virtual-tour/editor';
import { usePlacePhotosFlow } from '../../components/dashboard/inventory/usePlacePhotosFlow';
import { useApiErrorText } from '../../hooks/useApiErrorText';
import type { DashboardUnit } from '../../types';
import { useUnitTourRooms } from '../hooks/useUnitTourRooms';

const FloorPlanPhotoPlacer = lazy(() => import('@/src/features/seller/components/FloorPlanPhotoPlacer'));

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

/** The 360° rooms of a unit in its edit dialog. Every change is saved at once. */
export const UnitTourRoomsSection: React.FC<UnitTourRoomsSectionProps> = ({ developmentId, unitId, rooms, canUpload, canRemove, onUnit, preparePlan }) => {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const { add, save, remove, saving, removing } = useUnitTourRooms(developmentId, unitId, onUnit);
  const [planProblem, setPlanProblem] = useState<string | null>(null);
  const placing = usePlacePhotosFlow({
    photoCount: rooms.length,
    preparePlan: preparePlan ?? (async () => null),
    pickPhotos: () => undefined,
    onError: (err) => setPlanProblem(apiText.text(err)),
  });
  const start = () => {
    setPlanProblem(null);
    placing.start();
  };

  return (
    <TourRoomsEditor
      rooms={rooms}
      onAdd={add}
      onSave={save}
      onRemove={remove}
      saving={saving || removing}
      canEdit={canUpload}
      canRemove={canRemove}
      problem={planProblem}
      errorText={apiText.text}
      help={t('inventory.tourRooms.help', 'Upload one 360° picture per room, from a 360° camera, a phone app or a rendering (twice as wide as high). Buyers walk through the apartment on this site. You can use a tour link, these pictures, or both.')}
    >
      {({ busy, save: saveRooms }) => (
        <>
          <PlaceRoomsCallout
            rooms={rooms}
            hasPlan={!!preparePlan}
            needsPlan={t('inventory.tourRooms.needsPlan', 'Add this unit’s floor plan above first, then put the rooms on it.')}
            disabled={busy || placing.preparing}
            onStart={start}
          />
          {placing.planUrl && (
            <Suspense fallback={null}>
              <FloorPlanPhotoPlacer
                floors={[{ url: placing.planUrl, label: t('inventory.floorplan.title', 'Floorplan') }]}
                photos={rooms.map((r) => ({ url: r.url, floorplanSpot: r.spot }))}
                onSave={(spots) => saveRooms(rooms.map((r, i) => ({ ...r, spot: spots[i] })))}
                onClose={placing.close}
              />
            </Suspense>
          )}
        </>
      )}
    </TourRoomsEditor>
  );
};
