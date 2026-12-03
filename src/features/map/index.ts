/**
 * map: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as LazyMap, useWarmMap } from './components/LazyMap';
export { default as MapComponent } from './components/MapComponent';
export { default as MapLoadingVeil } from './components/MapLoadingVeil';
export { GOOGLE_MAPS_MAP_ID, useGoogleMapLoader } from './hooks/useGoogleMapLoader';
export { readMapView, rememberOpenedProperty } from './mapViewMemory';
export { fetchPoiTile } from './poi/poiApi';
export { tilesInBounds } from './poi/poiTiles';
export type { ViewBounds } from './poi/poiTiles';
export type { Poi, PoiCategory } from './poi/poiTypes';
export { markerEventTag, markerEventTagHtml } from './utils/markerEventTag';
