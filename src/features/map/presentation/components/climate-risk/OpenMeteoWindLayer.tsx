import { useEffect, useRef } from 'react';
import type React from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useOpenMeteoGrid } from '../../hooks/useOpenMeteoGrid';
import { windArrowSize, windColor } from '../../../domain/climateOverlays';
import { useMapBounds } from './useMapBounds';

/**
 * Wind overlay using Open-Meteo data.
 * Renders wind arrows at grid points colored by speed.
 */
export const OpenMeteoWindLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const map = useMap();
  const bounds = useMapBounds();
  const { data } = useOpenMeteoGrid(bounds, 'wind');
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (markersRef.current) {
      map.removeLayer(markersRef.current);
      markersRef.current = null;
    }

    if (!data.length) return;

    const group = L.layerGroup();

    data.forEach(point => {
      if (point.windSpeed == null || point.windDirection == null) return;

      const speed = point.windSpeed; // km/h
      const dir = point.windDirection; // degrees

      // Color by wind speed: calm → light blue, strong → dark blue
      const color = windColor(speed);

      // Arrow size scales with speed (min 14, max 28)
      const arrowSize = windArrowSize(speed);

      const icon = L.divIcon({
        className: '',
        iconSize: [arrowSize, arrowSize],
        iconAnchor: [arrowSize / 2, arrowSize / 2],
        html: `<svg width="${arrowSize}" height="${arrowSize}" viewBox="0 0 24 24"
                    style="transform:rotate(${dir}deg);opacity:${opacity}"
                    xmlns="http://www.w3.org/2000/svg">
                 <path d="M12 2 L8 14 L12 11 L16 14 Z"
                       fill="${color}" stroke="rgba(255,255,255,0.6)" stroke-width="1"/>
               </svg>`,
      });

      L.marker([point.lat, point.lng], { icon, interactive: false }).addTo(group);
    });

    group.addTo(map);
    markersRef.current = group;

    return () => {
      if (markersRef.current) {
        map.removeLayer(markersRef.current);
        markersRef.current = null;
      }
    };
  }, [map, data, opacity]);

  return null;
};
