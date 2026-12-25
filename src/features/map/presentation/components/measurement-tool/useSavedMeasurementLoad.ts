import { useEffect } from 'react';
import L from 'leaflet';
import { measurementApiClient } from '../../../data/measurement/measurementApi';
import { replaceQueryString } from '@/src/app/router/navigation';
import type { SavedMeasurement } from './measurementToolTypes';

/**
 * Shows a saved measurement: the one named by ?measurementId= (fetched, the map
 * fitted to it, the id then taken off the link) or the one passed in.
 * `showSaved` must be stable.
 */
export function useSavedMeasurementLoad(
  enabled: boolean,
  map: L.Map,
  viewMeasurement: SavedMeasurement | null | undefined,
  showSaved: (measurement: SavedMeasurement) => void,
) {
  // Load measurement from backend if measurementId is in URL
  useEffect(() => {
    if (enabled) {
      const searchParams = new URLSearchParams(window.location.search);
      const measurementId = searchParams.get('measurementId');

      if (measurementId) {
        // Fetch measurement from backend
        measurementApiClient.getMeasurementById(measurementId)
          .then((response) => {
            if (response.measurement) {
              const measurement = response.measurement;
              showSaved(measurement as SavedMeasurement);

              // Fit map to show entire measurement with padding
              if (measurement.points.length > 0) {
                const bounds = L.latLngBounds(
                  measurement.points.map((p: { lat: number; lng: number }) => [p.lat, p.lng] as [number, number])
                );
                map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
              }

              // Clean up URL
              const params = new URLSearchParams(window.location.search);
              params.delete('measurementId');
              replaceQueryString(params);
            }
          })
          .catch(() => {
            // Failed to fetch measurement from backend
          });
      }
    }
  }, [enabled, map, showSaved]);

  // Also handle viewMeasurement prop if passed directly
  useEffect(() => {
    if (enabled && viewMeasurement) {
      showSaved(viewMeasurement);
    }
  }, [enabled, viewMeasurement, showSaved]);
}
