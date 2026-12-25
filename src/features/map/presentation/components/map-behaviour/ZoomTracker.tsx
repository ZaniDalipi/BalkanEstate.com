import React from 'react';
import { useMapEvents } from 'react-leaflet';

/**
 * ZoomTracker Component - tracks zoom level changes
 */
export const ZoomTracker: React.FC<{ onZoomChange: (zoom: number) => void }> = ({ onZoomChange }) => {
  useMapEvents({
    zoomend: (e) => {
      onZoomChange(e.target.getZoom());
    },
    load: (e) => {
      onZoomChange(e.target.getZoom());
    },
  });
  return null;
};
