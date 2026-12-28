import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlaceRoomsCallout, TourRoomsEditor } from '@/src/features/virtual-tour/editor';
import type { ListingTour } from '../hooks/useListingTour';

const FloorPlanPhotoPlacer = lazy(() => import('../../components/FloorPlanPhotoPlacer'));

interface ListingTourRoomsProps {
  tour: ListingTour;
  /** The listing's floor plans, saved or just picked. */
  floors: { url: string; label: string }[];
}

/** The listing's own 360° pictures: one per room, put on its floor plans. */
export const ListingTourRooms: React.FC<ListingTourRoomsProps> = ({ tour, floors }) => {
  const { t } = useTranslation('seller');
  const [placing, setPlacing] = useState(false);
  const { rooms, setRooms, add } = tour;

  return (
    <TourRoomsEditor
      rooms={rooms}
      onAdd={add}
      onSave={async (next) => setRooms(next)}
      onRemove={async (id) => setRooms((all) => all.filter((r) => r.id !== id))}
      help={t('createListing.virtualTour.rooms.help', 'Upload one 360° picture per room, from a 360° camera, a phone app or a rendering (twice as wide as high). Buyers then walk through the property on this site. You can use the link, these pictures, or both.')}
    >
      {({ busy, save }) => (
        <>
          <PlaceRoomsCallout
            rooms={rooms}
            hasPlan={floors.length > 0}
            needsPlan={t('createListing.virtualTour.rooms.needsPlan', 'Add a floor plan above, and you can put the rooms on it.')}
            disabled={busy}
            onStart={() => setPlacing(true)}
          />
          {placing && floors.length > 0 && (
            <Suspense fallback={null}>
              <FloorPlanPhotoPlacer
                floors={floors}
                photos={rooms.map((r) => ({ url: r.url, floorplanSpot: r.spot }))}
                onSave={(spots) => save(rooms.map((r, i) => ({ ...r, spot: spots[i] })))}
                onClose={() => setPlacing(false)}
              />
            </Suspense>
          )}
        </>
      )}
    </TourRoomsEditor>
  );
};
