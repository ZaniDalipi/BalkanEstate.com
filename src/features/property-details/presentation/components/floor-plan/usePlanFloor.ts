import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { FloorplanLevel, PropertyImage } from '@/src/shared/types/models';
import { spotFloor } from '@/shared/utils/floorplans';

/**
 * The floor on the stage. It follows the photo on screen; the floor cards and the
 * phone's floor switcher change it by hand (`onChange` resets what belongs to a floor).
 */
export function usePlanFloor(floors: FloorplanLevel[], currentPhoto: PropertyImage | undefined, onChange: () => void) {
  const { t } = useTranslation(['property']);
  const [floor, setFloor] = useState(() => Math.min(spotFloor(currentPhoto?.floorplanSpot), Math.max(0, floors.length - 1)));

  const selectFloor = useCallback((i: number) => {
    if (i === floor) return;
    setFloor(i);
    onChange();
  }, [floor, onChange]);

  // Only when the photo changes — not when the user picks another floor.
  const latestRef = useRef({ selectFloor, count: floors.length });
  latestRef.current = { selectFloor, count: floors.length };
  useEffect(() => {
    const spot = currentPhoto?.floorplanSpot;
    if (spot && spotFloor(spot) < latestRef.current.count) latestRef.current.selectFloor(spotFloor(spot));
  }, [currentPhoto]);

  const floorLabel = useCallback(
    (i: number) => floors[i]?.label || t('property:floorPlan.viewer.floorN', 'Floor {{n}}', { n: i + 1 }),
    [floors, t],
  );

  return { floor, selectFloor, floorLabel, imageUrl: floors[floor]?.url ?? '' };
}
