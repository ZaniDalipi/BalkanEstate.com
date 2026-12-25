/** Where the Leaflet markers stand: valid coordinates, homes on one spot fanned out, and the fly-in after the splash. */

import type { Property } from '@/src/shared/types/models';
import { validateCoordinates } from '@/shared/utils/validation';

/**
 * A property is mappable only when it carries coordinates that are real
 * numbers inside the valid lat/lng ranges. Guards against corrupt API rows
 * (null island, out-of-range, NaN) placing markers in the ocean.
 */
export const hasValidCoordinates = (prop: Property): prop is Property & { lat: number; lng: number } => {
  if (prop.lat == null || prop.lng == null) return false;
  return validateCoordinates(prop.lat, prop.lng).isValid;
};

// Compute small offsets for properties sharing the same coordinates
// so they don't stack on top of each other. Uses circular distribution.
export const computeColocatedOffsets = (properties: Property[]): Map<string, [number, number]> => {
  const offsets = new Map<string, [number, number]>();
  const PRECISION = 5; // ~1.1m precision for grouping
  const OFFSET_RADIUS = 0.00015; // ~17m offset radius

  // Group properties by rounded lat/lng
  const groups = new Map<string, Property[]>();
  for (const prop of properties) {
    if (!hasValidCoordinates(prop)) continue;
    const key = `${prop.lat.toFixed(PRECISION)},${prop.lng.toFixed(PRECISION)}`;
    const group = groups.get(key);
    if (group) {
      group.push(prop);
    } else {
      groups.set(key, [prop]);
    }
  }

  // Apply circular offsets for groups with multiple properties
  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    const angleStep = (2 * Math.PI) / group.length;
    for (let i = 0; i < group.length; i++) {
      const angle = i * angleStep;
      const latOffset = OFFSET_RADIUS * Math.cos(angle);
      const lngOffset = OFFSET_RADIUS * Math.sin(angle);
      offsets.set(group[i].id, [latOffset, lngOffset]);
    }
  }

  return offsets;
};

/**
 * Where a marker flies in from after the splash: a golden-angle starburst, each
 * marker from its own direction, the cascade staggered over at most 2 s.
 */
export const entranceFlight = (index: number, total: number) => {
  // Golden angle distribution for even spread of directions
  const goldenAngle = 137.508 * (Math.PI / 180);
  const angle = index * goldenAngle;
  const distance = 400 + (index % 7) * 80;
  const flyX = Math.round(Math.cos(angle) * distance);
  const flyY = Math.round(Math.sin(angle) * distance);
  const flyR = Math.round(Math.cos(angle * 2) * 25);
  // Stagger: cap total cascade at 2s regardless of marker count
  const maxStagger = 2000;
  const delay = total > 1 ? Math.round((index / (total - 1)) * maxStagger) : 0;
  return { flyX, flyY, flyR, delay };
};
