import React from 'react';
import { useMap } from 'react-leaflet';
import type { Map as LeafletMap } from 'leaflet';

/** Fits the map to the drawn shapes, through the global Leaflet when it is there. */
const FitBounds: React.FC<{ geoData?: { features: unknown[] } }> = ({ geoData }) => {
  const map = useMap() as LeafletMap;
  React.useEffect(() => {
    if (!geoData?.features.length) return;
    try {
      const LLib = (window as unknown as { L: { geoJSON: (d: unknown) => { getBounds: () => unknown } } }).L;
      if (LLib) {
        const bounds = LLib.geoJSON(geoData).getBounds();
        if (bounds) (map as unknown as { fitBounds: (b: unknown, o: unknown) => void }).fitBounds(bounds, { padding: [24, 24] });
      }
    } catch {
      // ignore
    }
  }, [geoData, map]);
  return null;
};

export default FitBounds;
