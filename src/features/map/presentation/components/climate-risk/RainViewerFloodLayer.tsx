import React from 'react';
import { TileLayer } from 'react-leaflet';
import { useRainViewer } from '../../hooks/useRainViewer';

/**
 * RainViewer precipitation layer for Leaflet
 */
export const RainViewerFloodLayer: React.FC<{ opacity: number }> = ({ opacity }) => {
  const { tileUrl, isLoading, error } = useRainViewer(true);

  if (isLoading || error || !tileUrl) return null;

  return (
    <TileLayer
      key={tileUrl}
      url={tileUrl}
      attribution='&copy; <a href="https://www.rainviewer.com/">RainViewer</a>'
      opacity={opacity}
      maxZoom={20}
      minZoom={1}
      tileSize={256}
    />
  );
};
