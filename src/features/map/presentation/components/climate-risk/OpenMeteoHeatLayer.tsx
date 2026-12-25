import { useEffect, useRef } from 'react';
import type React from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import { useOpenMeteoGrid } from '../../hooks/useOpenMeteoGrid';
import { HEAT_GRADIENT, temperatureIntensity } from '../../../domain/climateOverlays';
import { useMapBounds } from './useMapBounds';

/**
 * Temperature overlay using Open-Meteo + leaflet.heat
 * Creates a smooth gradient from grid point temperatures.
 */
export const OpenMeteoHeatLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const map = useMap();
  const bounds = useMapBounds();
  const { data } = useOpenMeteoGrid(bounds, 'temperature');
  const layerRef = useRef<L.HeatLayer | null>(null);

  useEffect(() => {
    // Clean up previous
    if (layerRef.current) {
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }

    if (!data.length) return;

    // Map temperature to 0-1 intensity (-20°C → 0, 45°C → 1)
    const heatData = data
      .filter(p => p.temperature != null)
      .map(p => [p.lat, p.lng, temperatureIntensity(p.temperature!)] as [number, number, number]);

    const heat = L.heatLayer(heatData, {
      radius: 55,
      blur: 45,
      maxZoom: 18,
      max: 1,
      minOpacity: opacity * 0.6,
      gradient: HEAT_GRADIENT,
    });

    heat.addTo(map);
    layerRef.current = heat;

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
    };
  }, [map, data, opacity]);

  return null;
};
