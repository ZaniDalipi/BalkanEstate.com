import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { cameraForBounds, type CameraTarget } from './clusterCamera';
import { CLUSTER_FIT_PADDING } from './clusterCamera';

/**
 * As close as a tap on a bubble goes. From 16 on the map draws every listing
 * itself, so homes on the very same spot can be opened from there.
 */
const MAX_TAP_ZOOM = 17;

/** Same spot and count: the bubble on screen can stay. */
export const clusterKey = ({ lat, lng, count }: MapCluster): string => `${lat.toFixed(5)},${lng.toFixed(5)},${count}`;

/** Where the map goes when a bubble is tapped: its own listings, always a step closer. */
export function clusterTarget(cluster: MapCluster, viewport: { width: number; height: number }, currentZoom: number): CameraTarget {
  const fit = cameraForBounds({ bounds: cluster, viewport, padding: CLUSTER_FIT_PADDING, maxZoom: MAX_TAP_ZOOM });
  return { center: fit.center, zoom: Math.max(fit.zoom, currentZoom + 1) };
}
