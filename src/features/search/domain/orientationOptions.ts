import type { Orientation } from '@/src/shared/types';

/** The directions a listing can face, clockwise from north, with English fallbacks for `search:orientationOptions`. */
export const ORIENTATION_OPTIONS: readonly { value: Exclude<Orientation, 'any'>; fallback: string }[] = [
  { value: 'north', fallback: 'North' }, { value: 'northEast', fallback: 'North-east' },
  { value: 'east', fallback: 'East' }, { value: 'southEast', fallback: 'South-east' },
  { value: 'south', fallback: 'South' }, { value: 'southWest', fallback: 'South-west' },
  { value: 'west', fallback: 'West' }, { value: 'northWest', fallback: 'North-west' },
];
