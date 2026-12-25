import type L from 'leaflet';

/** Has the map re-measure its container, once the map is ready (before that, it does nothing). */
export function invalidateWhenReady(map: L.Map): void {
  try {
    if (map && map.getContainer()) {
      map.invalidateSize();
    }
  } catch {
    // Map not ready yet, ignore
  }
}
