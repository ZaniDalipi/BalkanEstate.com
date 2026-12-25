import React from 'react';
import { useMapServices } from '../../hooks/useMapServices';
import { OWMTileLayer } from './OWMTileLayer';
import { OpenMeteoWindLayer } from './OpenMeteoWindLayer';
import { OpenMeteoHeatLayer } from './OpenMeteoHeatLayer';

/** Wind: OpenWeatherMap tiles when the server has its key, else the Open-Meteo arrows. */
export const WindLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const { owm } = useMapServices();
  if (owm) return <OWMTileLayer layer="wind_new" opacity={opacity} />;
  return <OpenMeteoWindLayer opacity={opacity} />;
};

/** Heat: OpenWeatherMap tiles when the server has its key, else the Open-Meteo heat map. */
export const HeatLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const { owm } = useMapServices();
  if (owm) return <OWMTileLayer layer="temp_new" opacity={opacity} />;
  return <OpenMeteoHeatLayer opacity={opacity} />;
};
