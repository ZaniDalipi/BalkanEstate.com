import { useCallback, useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import type { MapComponentProps } from './mapComponentProps';

/**
 * Map moves: passed on to the page at once (always its latest handler), while
 * the centre shown by the map's readouts follows 100 ms later; and the zoom.
 */
export function useMapCentre(onMapMove: MapComponentProps['onMapMove']) {
  const [mapCenterLng, setMapCenterLng] = useState<number>(22); // Default Balkans longitude
  const [mapCenterLat, setMapCenterLat] = useState<number>(41); // Default Balkans latitude
  const [currentZoom, setCurrentZoom] = useState<number>(7); // Current zoom level for display

  // Use ref for onMapMove to prevent infinite loops when callback changes
  const onMapMoveRef = useRef(onMapMove);
  useEffect(() => {
    onMapMoveRef.current = onMapMove;
  });

  // Debounce ref for map center updates to prevent infinite loops with popup autoPan
  const mapCenterDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup debounce timeout on unmount
  useEffect(() => {
    return () => {
      if (mapCenterDebounceRef.current) {
        clearTimeout(mapCenterDebounceRef.current);
      }
    };
  }, []);

  // Update map center coordinates when map moves (debounced to prevent popup autoPan loops)
  const handleMapMoveWithCenter = useCallback((bounds: L.LatLngBounds, center: L.LatLng, zoom: number) => {
    // Always call the parent callback immediately for search updates
    onMapMoveRef.current(bounds, center, zoom);

    // Debounce the internal state updates to prevent infinite loops
    // when popup autoPan triggers moveend events
    if (mapCenterDebounceRef.current) {
      clearTimeout(mapCenterDebounceRef.current);
    }
    mapCenterDebounceRef.current = setTimeout(() => {
      setMapCenterLng(center.lng);
      setMapCenterLat(center.lat);
    }, 100);
  }, []);

  return { mapCenterLng, mapCenterLat, currentZoom, setCurrentZoom, handleMapMoveWithCenter };
}
