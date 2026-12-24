import { useCallback, useState } from 'react';
import type { FloorplanSpot } from '@/src/shared/types/models';
import { normalizeAngle } from '@/shared/utils/validation';
import { spotFloor } from '@/shared/utils/floorplans';
import {
    clearSpot, firstUnplacedIndex, patchSpot, spotOnFloor, TURN_STEP, type Spots,
} from '@/src/features/seller/domain/photoPlacer';

/**
 * The placer's editing state: each photo's spot, the selected photo and the
 * floor on screen. Picking a photo already placed takes you to its floor.
 */
export function usePhotoSpots(photos: { floorplanSpot?: FloorplanSpot }[]) {
    const [spots, setSpots] = useState<Spots>(() => photos.map(p => p.floorplanSpot));
    // Both start from the first spots (the state above), read once at mount.
    const [selected, setSelected] = useState(() => firstUnplacedIndex(spots));
    const [floor, setFloor] = useState(() => spotFloor(spots[firstUnplacedIndex(spots)]));

    const selectPhoto = (index: number) => {
        setSelected(index);
        const spot = spots[index];
        if (spot) setFloor(spotFloor(spot));
    };

    const updateSpot = useCallback((index: number, patch: Partial<FloorplanSpot>) => {
        setSpots(prev => patchSpot(prev, index, patch));
    }, []);

    // A spot placed on another floor isn't drawn (or turned) on this one.
    const selectedSpot = spotOnFloor(spots[selected], floor);

    const rotate = (delta: -1 | 1) => {
        if (!selectedSpot) return;
        updateSpot(selected, { angle: normalizeAngle(selectedSpot.angle + delta * TURN_STEP) });
    };
    const removeSelected = () => setSpots(prev => clearSpot(prev, selected));

    return {
        spots, selected, setSelected, floor, setFloor, selectPhoto, updateSpot,
        selectedSpot, rotate, removeSelected,
        placedCount: spots.filter(Boolean).length,
    };
}

export type PhotoSpotsState = ReturnType<typeof usePhotoSpots>;
