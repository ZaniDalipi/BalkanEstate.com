/**
 * How many floors the 3D map draws for a listing's building. When the
 * listing doesn't say how many floors the building has (common for imported
 * listings), it has at least as many as the listing's own floor, so the map
 * draws that: floor 6 → 6/6. Only the map uses this; the listing itself
 * still shows no floor count.
 */
export const mapFloorCount = (floorNumber?: number | null, totalFloors?: number | null): number | undefined => {
  if (totalFloors != null && totalFloors >= 1) return totalFloors;
  if (floorNumber != null && Number.isInteger(floorNumber) && floorNumber >= 1) return floorNumber;
  return undefined;
};
