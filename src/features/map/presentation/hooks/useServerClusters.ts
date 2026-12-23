import { useEffect, useRef } from 'react';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { createClusterRenderer, flyCamera, playActivationFeedback, viewportOf } from '../dom/clusterZoom';
import { detachMarker } from '../dom/detachMarker';
import { clusterKey, clusterTarget } from '../../domain/serverClusters';
import { useClusterLabel } from './useClusterLabel';

type Bubble = google.maps.marker.AdvancedMarkerElement;

/** Draws the server's counts on the Google map; a tap flies to the listings counted. */
export function useServerClusters(map: google.maps.Map | null, clusters: readonly MapCluster[], isShown: boolean): void {
  const getAriaLabel = useClusterLabel();
  const bubbles = useRef(new Map<string, Bubble>());
  const cancelFlight = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!map) return;
    const wanted = new Map(isShown ? clusters.map((cluster) => [clusterKey(cluster), cluster]) : []);
    bubbles.current.forEach((bubble, key) => {
      if (wanted.has(key)) return;
      detachMarker(bubble);
      bubbles.current.delete(key);
    });

    const renderer = createClusterRenderer({ getAriaLabel });
    wanted.forEach((cluster, key) => {
      if (bubbles.current.has(key)) return;
      const bubble = renderer.render({ count: cluster.count, position: { lat: cluster.lat, lng: cluster.lng } });
      bubble.addListener('gmp-click', () => {
        cancelFlight.current?.();
        playActivationFeedback(bubble.content as HTMLElement);
        cancelFlight.current = flyCamera(map, clusterTarget(cluster, viewportOf(map), map.getZoom() ?? 0));
      });
      bubble.map = map;
      bubbles.current.set(key, bubble);
    });
  }, [map, clusters, isShown, getAriaLabel]);

  useEffect(() => {
    const drawn = bubbles.current;
    return () => {
      cancelFlight.current?.();
      drawn.forEach((bubble) => detachMarker(bubble));
      drawn.clear();
    };
  }, [map]);
}
