/** Compass directions for the 3D view's facing indicator. */

const FULL = ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'];
const SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** The nearest of the 8 compass directions, spelt out ('Northeast'); also its i18n key. */
export const cardinalKey = (bearing: number): string => FULL[Math.round(bearing / 45) % 8];

/** The nearest of the 8 compass directions, abbreviated ('NE'); also its i18n key. */
export const cardinalShortKey = (bearing: number): string => SHORT[Math.round(bearing / 45) % 8];

const ORIENTATION_BEARINGS: Record<string, number> = {
  north: 0, northEast: 45, east: 90, southEast: 135,
  south: 180, southWest: 225, west: 270, northWest: 315,
};

/** A listing's orientation key ('southEast') as a compass bearing in degrees (0 when unknown). */
export const orientationToBearing = (orient: string): number => ORIENTATION_BEARINGS[orient] ?? 0;
