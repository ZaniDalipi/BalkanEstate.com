/**
 * Progressive comparable discovery: start in the subject's building and widen
 * ring by ring until there is enough independent evidence. The radii are
 * configurable starting points; sparse markets (rural, mountain) and sparse
 * categories (land, luxury) scale them out.
 */

import type { MarketProfile } from '../../../shared/places/places';

export type RingKind = 'building' | 'radius' | 'neighbourhood' | 'segment-in-city' | 'city';

export interface SearchRing {
  id: string;
  kind: RingKind;
  /** Metres, for radius rings. */
  radiusM?: number;
}

export const DEFAULT_RINGS: readonly SearchRing[] = [
  { id: 'building', kind: 'building' },
  { id: 'r250', kind: 'radius', radiusM: 250 },
  { id: 'r500', kind: 'radius', radiusM: 500 },
  { id: 'r1000', kind: 'radius', radiusM: 1000 },
  { id: 'neighbourhood', kind: 'neighbourhood' },
  { id: 'r2000', kind: 'radius', radiusM: 2000 },
  { id: 'r5000', kind: 'radius', radiusM: 5000 },
  { id: 'similar-segment', kind: 'segment-in-city' },
  { id: 'city', kind: 'city' },
];

const PROFILE_SCALE: Record<MarketProfile, number> = {
  capital: 1,
  urban: 1.2,
  coastal: 1.2,
  lake: 1.2,
  mountain: 3,
  rural: 4,
};

export function scaledRings(
  rings: readonly SearchRing[],
  profile: MarketProfile | null,
  methodologyScale: number,
): SearchRing[] {
  const scale = (profile ? PROFILE_SCALE[profile] : 1.5) * methodologyScale;
  return rings.map((r) => (r.radiusM === undefined ? r : { ...r, radiusM: Math.round(r.radiusM * scale) }));
}

/** Widest radius the candidate query needs to cover, in metres. */
export const maxRadius = (rings: readonly SearchRing[]): number =>
  rings.reduce((m, r) => Math.max(m, r.radiusM ?? 0), 0);
