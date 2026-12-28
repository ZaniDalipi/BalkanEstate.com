import { useCallback, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { TourRoom, TourRoomKind } from '@/src/features/virtual-tour';
import { uploadListingPanorama } from '../../data/listingTourApi';
import { remapRoomFloors } from '../../domain/listingTour';

/**
 * The 360° rooms of the listing form. A picture is uploaded as soon as it is
 * picked; which rooms the listing has is saved with the listing.
 */
export function useListingTour() {
  const [rooms, setRooms] = useState<TourRoom[]>([]);
  const { mutateAsync, isPending: uploading } = useMutation({ mutationFn: uploadListingPanorama });

  const add = useCallback(
    async ({ file, kind }: { file: File; kind: TourRoomKind }) => {
      const picture = await mutateAsync(file);
      setRooms((all) => [...all, { id: picture.publicId, kind, ...picture }]);
    },
    [mutateAsync]
  );
  const remapFloors = useCallback((floorAfter: (floor: number) => number | null) => setRooms((all) => remapRoomFloors(all, floorAfter)), []);

  return useMemo(() => ({ rooms, setRooms, add, uploading, remapFloors }), [rooms, add, uploading, remapFloors]);
}

export type ListingTour = ReturnType<typeof useListingTour>;
