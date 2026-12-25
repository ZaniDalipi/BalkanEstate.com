import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import type { MeasurementDTO as SavedMeasurement } from '../../../data/measurement/measurementApi';

// Component to fit bounds when measurements change
export const FitBoundsToMeasurements: React.FC<{ measurements: SavedMeasurement[], selectedId: string | null }> = ({ measurements, selectedId }) => {
  const map = useMap();

  useEffect(() => {
    if (measurements.length === 0) return;

    if (selectedId) {
      // Fit to selected measurement
      const selected = measurements.find(m => m.id === selectedId);
      if (selected && selected.points.length > 0) {
        const bounds = L.latLngBounds(selected.points.map(p => [p.lat, p.lng] as [number, number]));
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
      }
    } else {
      // Fit to all measurements
      const allPoints = measurements.flatMap(m => m.points);
      if (allPoints.length > 0) {
        const bounds = L.latLngBounds(allPoints.map(p => [p.lat, p.lng] as [number, number]));
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 14 });
      }
    }
  }, [measurements, selectedId, map]);

  return null;
};
