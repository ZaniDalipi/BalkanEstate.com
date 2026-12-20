/** A floor and a building height, as stored on a listing. */
export interface ListingFloors {
  floorNumber?: number;
  totalFloors?: number;
}

const MAX_FLOOR = 100;

const inRange = (n: number | null | undefined, min: number): n is number =>
  n != null && Number.isInteger(n) && n >= min && n <= MAX_FLOOR;

/**
 * The listing's floor and the building's floor count from a feed. When the
 * feed gives a floor but no (usable) floor count, the building has at least
 * that many floors, so the floor stands in for it: floor 5 → 5 floors.
 */
export const resolveFloors = (floor: number | null | undefined, total: number | null | undefined): ListingFloors => {
  const floorNumber = inRange(floor, 0) ? floor : undefined;
  const totalFloors = inRange(total, 1) ? total : floorNumber && floorNumber >= 1 ? floorNumber : undefined;
  return {
    ...(floorNumber !== undefined && { floorNumber }),
    ...(totalFloors !== undefined && { totalFloors }),
  };
};
