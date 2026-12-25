/** The OSM Buildings (classic, Leaflet) plugin as this map uses it: its types, data sources and script. */

import type L from 'leaflet';

export interface BuildingInfo {
  featureId: string | number;
  lat: number;
  lon: number;
  height?: number;
  levels?: number;
  type?: string;
  name?: string;
}

/** A building as the OSM Buildings plugin hands it to `each`. */
export interface OsmBuildingsFeature {
  id?: string | number;
  wallColor?: string;
  roofColor?: string;
}

/** The parts of the OSM Buildings (classic, Leaflet) layer this component uses. */
export interface OsmBuildingsLayer extends L.Layer {
  load(url: string): OsmBuildingsLayer;
  style(style: object): OsmBuildingsLayer;
  date(date: Date): OsmBuildingsLayer;
  click(handler: (info: BuildingInfo) => void): OsmBuildingsLayer;
  each(handler: (feature: OsmBuildingsFeature) => boolean): OsmBuildingsLayer;
}

// Declare OSMBuildings on window (set by the plugin's script from the CDN)
declare global {
  interface Window {
    OSMBuildings?: new (map: L.Map) => OsmBuildingsLayer;
  }
}

// OSM Buildings data sources - primary and fallbacks
export const OSM_BUILDINGS_DATA_SOURCES = [
  'https://{s}.data.osmbuildings.org/0.2/59fcc2e8/tile/{z}/{x}/{y}.json',
  'https://{s}.data.osmbuildings.org/0.2/anonymous/tile/{z}/{x}/{y}.json',
];

// CDN sources for the OSM Buildings library
export const OSM_BUILDINGS_CDN = 'https://cdn.osmbuildings.org/classic/0.2.2b/OSMBuildings-Leaflet.js';
