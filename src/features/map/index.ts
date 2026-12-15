/**
 * map: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { default as LazyMap, useWarmMap } from './presentation/components/LazyMap';
export { default as MapComponent } from './presentation/components/MapComponent';
export { default as MapLoadingVeil } from './presentation/components/MapLoadingVeil';
export { GOOGLE_MAPS_MAP_ID, useGoogleMapLoader } from './presentation/hooks/useGoogleMapLoader';
export { readMapView, rememberOpenedProperty } from './data/mapViewMemory';
export { fetchPoiTile } from './data/poi/poiApi';
export { tilesInBounds } from './domain/poi/poiTiles';
export type { ViewBounds } from './domain/poi/poiTiles';
export type { Poi, PoiCategory } from './domain/poi/poiTypes';
export { markerEventTag, markerEventTagHtml } from './presentation/dom/markerEventTag';
