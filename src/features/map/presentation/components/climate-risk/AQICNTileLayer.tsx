import React from 'react';
import { TileLayer } from 'react-leaflet';

/**
 * AQICN air quality tile layer (free, no key)
 */
export const AQICNTileLayer: React.FC<{ opacity: number }> = ({ opacity }) => (
  <TileLayer
    url="https://tiles.aqicn.org/tiles/usepa-aqi/{z}/{x}/{y}.png"
    attribution='&copy; <a href="https://aqicn.org/">AQICN</a>'
    opacity={opacity}
    maxZoom={19}
    minZoom={1}
  />
);
