import { dotsPath } from '../domain/mapProjection';
import type { CountryGeometry } from '../domain/explorerTypes';
import { BALKAN_MAP_GEOMETRY as G } from './balkanMapGeometry.generated';

/** Outlines, label anchors and dotted land of the region; bundled, so the map makes no map-tile requests. */
export const MAP_STEP = G.dotStep;
export const CONTEXT_OUTLINE = G.context;

export const countryGeometry = (code: string): CountryGeometry | null => {
  const g = G.countries[code];
  return g ? { d: g.d, anchor: { x: g.anchor[0], y: g.anchor[1] } } : null;
};

const dotCache = new Map<string, string>();

/** The dots of one country (or `'ctx'` for the neighbours) as a single path; built once, then reused. */
export function dotsFor(key: string): string {
  let d = dotCache.get(key);
  if (d === undefined) {
    d = dotsPath(G.dots[key] ?? [], G.dotStep);
    dotCache.set(key, d);
  }
  return d;
}
