/**
 * Query keys of the map feature (moved from src/shared/query/queryKeys.ts in
 * P3-B7b, same shapes).
 */

// ============================================================================
// Terrain Query Keys
// Used by: map terrain (slope) tool — heights grid for a drawn area's box
// ============================================================================

export const terrainKeys = {
  all: ['terrain'] as const,
  grid: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'grid', bounds.south, bounds.west, bounds.north, bounds.east] as const,
  satellite: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'satellite', bounds.south, bounds.west, bounds.north, bounds.east] as const,
  buildings: (bounds: { south: number; west: number; north: number; east: number }) =>
    [...terrainKeys.all, 'buildings', bounds.south, bounds.west, bounds.north, bounds.east] as const,
};

// ============================================================================
// Places of interest on the search map
// Used by: presentation/poi/usePoiTiles
// ============================================================================

export const poiKeys = {
  all: ['pois'] as const,
  tile: (x: number, y: number) => [...poiKeys.all, 'tile', x, y] as const,
};
