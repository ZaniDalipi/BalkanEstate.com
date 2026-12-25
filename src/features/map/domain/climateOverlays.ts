/** The climate-risk overlays' rules: their legends, and the colours and sizes of the weather layers. */

import type { ClimateRiskType } from './mapLayers';

export interface LegendItem {
  color: string;
  label: string;
}

export interface LayerLegendConfig {
  legendTitle: string;
  legendColors: LegendItem[];
  source: string;
}

/** The legend per overlay; the sources depend on which optional services the server has (the "Very High" label is passed in translated). */
export const climateLegends = (
  services: { owm: boolean; firms: boolean },
  veryHighLabel: string,
): Record<Exclude<ClimateRiskType, 'none'>, LayerLegendConfig> => ({
  flood: {
    legendTitle: 'Precipitation Radar',
    source: 'RainViewer',
    legendColors: [
      { color: '#88bbee', label: 'Light' },
      { color: '#00ff00', label: 'Moderate' },
      { color: '#ffff00', label: 'Heavy' },
      { color: '#ff0000', label: 'Intense' },
    ],
  },
  fire: {
    legendTitle: 'Fire Danger Index',
    source: services.firms ? 'NASA FIRMS' : 'EFFIS Copernicus FWI',
    legendColors: [
      { color: '#008000', label: 'Low' },
      { color: '#ffff00', label: 'Moderate' },
      { color: '#ff8c00', label: 'High' },
      { color: '#ff0000', label: veryHighLabel },
      { color: '#800000', label: 'Extreme' },
    ],
  },
  wind: {
    legendTitle: 'Wind Speed',
    source: services.owm ? 'OpenWeatherMap' : 'Open-Meteo',
    legendColors: [
      { color: '#e8f4f8', label: 'Calm' },
      { color: '#a6d9e8', label: 'Light' },
      { color: '#5ab4cf', label: 'Moderate' },
      { color: '#1a8ab7', label: 'Strong' },
    ],
  },
  air: {
    legendTitle: 'Air Quality (EPA AQI)',
    source: 'WAQI/AQICN',
    legendColors: [
      { color: '#00e400', label: 'Good' },
      { color: '#ffff00', label: 'OK' },
      { color: '#ff7e00', label: 'Poor' },
      { color: '#ff0000', label: 'Bad' },
      { color: '#7e0023', label: 'Hazard' },
    ],
  },
  heat: {
    legendTitle: 'Temperature',
    source: services.owm ? 'OpenWeatherMap' : 'Open-Meteo',
    legendColors: [
      { color: '#313695', label: 'Cold' },
      { color: '#74add1', label: 'Cool' },
      { color: '#fee090', label: 'Warm' },
      { color: '#f46d43', label: 'Hot' },
      { color: '#a50026', label: 'Extreme' },
    ],
  },
});

/** A temperature as heat-map intensity: -20 °C and below → 0, 45 °C and above → 1. */
export const temperatureIntensity = (temperature: number) => Math.max(0, Math.min(1, (temperature + 20) / 65));

/** The heat map's colours from cold to hot. */
export const HEAT_GRADIENT = {
  0.0: '#313695',   // ≤-20 °C  deep blue
  0.15: '#4575b4',  // ~-10 °C
  0.3: '#74add1',   //   0 °C   light blue
  0.4: '#abd9e9',   //   6 °C
  0.5: '#fee090',   //  12 °C   yellow
  0.6: '#fdae61',   //  19 °C   orange
  0.75: '#f46d43',  //  29 °C   red-orange
  0.85: '#d73027',  //  35 °C   red
  1.0: '#a50026',   //  45 °C   dark red
};

/** A wind arrow's colour by speed (km/h): calm is light blue, strong is dark blue. */
export function windColor(speed: number): string {
  let color: string;
  if (speed < 5) color = '#b3e0ff';
  else if (speed < 15) color = '#66c2ff';
  else if (speed < 30) color = '#3399ff';
  else if (speed < 50) color = '#0066cc';
  else color = '#003366';
  return color;
}

/** A wind arrow's size by speed: from 14 to 28 px. */
export const windArrowSize = (speed: number) => Math.min(28, Math.max(14, 12 + speed * 0.35));
