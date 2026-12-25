import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';

/**
 * ZoomSnapAdjuster Component - enables fractional zoom only when zoomed in very close
 * Far away: whole zoom levels (zoomSnap=1)
 * Very close (18+): fractional zoom (zoomSnap=0.5)
 */
export const ZoomSnapAdjuster: React.FC<{ currentZoom: number }> = ({ currentZoom }) => {
  const map = useMap();

  useEffect(() => {
    const newZoomSnap = currentZoom >= 18 ? 0.5 : 1;
    const newZoomDelta = currentZoom >= 18 ? 0.5 : 1;

    if (map.options.zoomSnap !== newZoomSnap) {
      map.options.zoomSnap = newZoomSnap;
      map.options.zoomDelta = newZoomDelta;
    }
  }, [currentZoom, map]);

  return null;
};
