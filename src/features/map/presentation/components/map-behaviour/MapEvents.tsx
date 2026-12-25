import React, { useEffect, useRef } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import type L from 'leaflet';
import { invalidateWhenReady } from './invalidateWhenReady';

/**
 * MapEvents Component
 *
 * Handles map resize and movement events.
 * - Observes container size changes
 * - Invalidates map size on layout shifts
 * - Calls onMove when map bounds change
 */
export const MapEvents: React.FC<{
  onMove: (bounds: L.LatLngBounds, center: L.LatLng, zoom: number) => void;
  mapBounds: L.LatLngBounds | null;
  searchMode: 'manual' | 'ai';
}> = ({ onMove, mapBounds, searchMode }) => {
  const map = useMap();
  const hasInitialized = useRef(false);

  // Ensure bounds are set on initial mount - don't rely solely on 'load' event
  // Retries with increasing delays because the container may not have its
  // final dimensions computed immediately (layout race condition)
  useEffect(() => {
    if (!hasInitialized.current && map) {
      const delays = [50, 150, 400, 800];
      const timers: ReturnType<typeof setTimeout>[] = [];

      const tryInit = () => {
        if (hasInitialized.current) return;
        try {
          const container = map.getContainer();
          if (container && container.offsetWidth > 0 && container.offsetHeight > 0) {
            map.invalidateSize();
            const bounds = map.getBounds();
            const center = map.getCenter();
            if (bounds && center) {
              onMove(bounds, center, map.getZoom());
              hasInitialized.current = true;
            }
          }
        } catch {
          // Map not ready yet, next retry will handle it
        }
      };

      delays.forEach(delay => {
        timers.push(setTimeout(tryInit, delay));
      });

      return () => timers.forEach(t => clearTimeout(t));
    }
  }, [map, onMove]);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => {
      setTimeout(() => {
        invalidateWhenReady(map);
      }, 0);
    });

    let mapContainer: HTMLElement | null = null;
    try {
      mapContainer = map.getContainer();
      if (mapContainer) {
        resizeObserver.observe(mapContainer);
      }
    } catch {
      // Map not ready yet
    }

    // Force a resize check shortly after the component mounts.
    // This helps fix layout issues where the map container size isn't computed correctly on initial render.
    const timer = setTimeout(() => {
      invalidateWhenReady(map);
    }, 100);

    return () => {
      if (mapContainer) {
        resizeObserver.unobserve(mapContainer);
      }
      clearTimeout(timer);
    };
  }, [map]);

  useEffect(() => {
    if (mapBounds) {
      // This effect runs when the mapBounds prop changes. This happens after the parent
      // SearchPage component updates its state from the map's 'moveend' event.
      // By calling invalidateSize() in a timeout, we ensure the map re-checks its
      // container size *after* the React render cycle completes, fixing any
      // layout shifts that might occur from other components updating (like the property count).
      const timer = setTimeout(() => {
        invalidateWhenReady(map);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [map, mapBounds]);

  useEffect(() => {
    // When the search mode changes (e.g., from manual to AI), the left panel's content
    // might change, causing a layout shift. We need to tell the map to re-check
    // its container size to fill the space correctly.
    const timer = setTimeout(() => {
      invalidateWhenReady(map);
    }, 50); // A small delay to let layout settle
    return () => clearTimeout(timer);
  }, [map, searchMode]);

  useMapEvents({
    load: () => {
      // Initial load - call onMove after ensuring map is ready
      try {
        const bounds = map.getBounds();
        const center = map.getCenter();
        if (bounds && center) {
          onMove(bounds, center, map.getZoom());
        }
      } catch {
        // Debug removed
      }

      // Force map to invalidate size and re-render layers after a short delay
      // This ensures markers render properly on first load
      // Note: We don't fire 'moveend' here as onMove was already called above,
      // and firing it again can cause infinite update loops
      setTimeout(() => {
        invalidateWhenReady(map);
      }, 150);
    },
    moveend: () => {
      try {
        const bounds = map.getBounds();
        const center = map.getCenter();
        if (bounds && center) {
          onMove(bounds, center, map.getZoom());
        }
      } catch {
        // Debug removed
      }
    },
  });

  return null;
};
