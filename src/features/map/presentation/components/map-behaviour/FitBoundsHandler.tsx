import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import type L from 'leaflet';

/**
 * FitBoundsHandler Component - fits the map to drawnBounds when they exist
 * Used in saved searches to show the saved search area
 */
export const FitBoundsHandler: React.FC<{ drawnBounds: L.LatLngBounds | null }> = ({ drawnBounds }) => {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (!drawnBounds || hasFittedRef.current) return;

    try {
      // Fit the map to the drawn bounds with padding
      map.fitBounds(drawnBounds, { padding: [50, 50], animate: true, duration: 0.5 });
      hasFittedRef.current = true;
    } catch {
      // Silently handle bounds fitting error
    }
  }, [map, drawnBounds]);

  return null;
};
