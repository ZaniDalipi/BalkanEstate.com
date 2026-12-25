/**
 * ClimateRiskLayer Component (Leaflet)
 *
 * Displays climate risk overlays on the Leaflet map using free, working data sources:
 *   - Flood: RainViewer precipitation radar (free, no API key)
 *   - Fire:  EFFIS Copernicus VIIRS active fire detections via WMS (free, no API key)
 *   - Wind:  OWM tiles if key set, otherwise Open-Meteo grid (free, no API key)
 *   - Air:   AQICN EPA air quality index tiles (free, no API key)
 *   - Heat:  OWM tiles if key set, otherwise Open-Meteo grid via leaflet.heat (free)
 */
import React from 'react';
import type { ClimateRiskType } from '../../domain/mapLayers';
import { RainViewerFloodLayer } from './climate-risk/RainViewerFloodLayer';
import { WMSFireLayer } from './climate-risk/WMSFireLayer';
import { AQICNTileLayer } from './climate-risk/AQICNTileLayer';
import { WindLayer, HeatLayer } from './climate-risk/WeatherLayers';

export type { ClimateRiskType } from '../../domain/mapLayers';
export { ClimateRiskLegend } from './climate-risk/ClimateRiskLegend';

interface ClimateRiskLayerProps {
  riskType: ClimateRiskType;
  opacity?: number;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

const ClimateRiskLayer: React.FC<ClimateRiskLayerProps> = ({ riskType, opacity = 0.6 }) => {
  if (riskType === 'none') return null;

  switch (riskType) {
    case 'flood':
      return <RainViewerFloodLayer opacity={opacity} />;
    case 'fire':
      return <WMSFireLayer opacity={opacity} />;
    case 'wind':
      return <WindLayer opacity={opacity} />;
    case 'air':
      return <AQICNTileLayer opacity={opacity} />;
    case 'heat':
      return <HeatLayer opacity={opacity} />;
    default:
      return null;
  }
};

export default ClimateRiskLayer;
