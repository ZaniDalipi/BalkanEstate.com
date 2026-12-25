import React from 'react';
import { TileLayer } from 'react-leaflet';
import { weatherTileProxyUrl } from '../../hooks/useMapServices';

/**
 * OWM tile layer (for wind and heat) - only when API key present
 */
export const OWMTileLayer: React.FC<{
  layer: 'wind_new' | 'temp_new';
  opacity: number;
}> = ({ layer, opacity }) => {
  const url = weatherTileProxyUrl(layer);

  return (
    <TileLayer
      url={url}
      attribution='&copy; <a href="https://openweathermap.org/">OpenWeatherMap</a>'
      opacity={opacity}
      maxZoom={19}
      minZoom={1}
    />
  );
};
