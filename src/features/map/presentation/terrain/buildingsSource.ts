/**
 * Building footprints for the 3D view, read from OpenFreeMap's vector tiles.
 * The requests are in data/terrain/buildingTilesApi; this file decodes the
 * tiles, which needs the pbf and @mapbox/vector-tile packages, so it sits in
 * presentation.
 */
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import type { GridBounds } from '../../domain/terrain/types';
import {
  buildingsWithin, tileBuildings, tilesCovering, type Building, type TileFeature,
} from '../../domain/terrain/buildingFootprints';
import { fetchTileBytes, fetchTileUrlTemplate } from '../../data/terrain/buildingTilesApi';

const TIMEOUT_MS = 15000;
/** Polygon, in vector-tile geometry types. */
const POLYGON = 3;

/**
 * The buildings wholly inside a box, from OpenStreetMap vector tiles, with
 * their heights. Rejects if the index or any tile can't be read, so the view
 * shows no buildings rather than some.
 */
export async function fetchBuildings(area: GridBounds): Promise<Building[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const template = await fetchTileUrlTemplate(controller.signal);
    const perTile = await Promise.all(tilesCovering(area).map(async (tile) => {
      const url = template.replace('{z}', String(tile.z)).replace('{x}', String(tile.x)).replace('{y}', String(tile.y));
      const data = await fetchTileBytes(url, controller.signal);
      const layer = new VectorTile(new Pbf(data)).layers.building;
      if (!layer) return [];
      const features: TileFeature[] = [];
      for (let i = 0; i < layer.length; i++) {
        const f = layer.feature(i);
        if (f.type === POLYGON) features.push({ rings: f.loadGeometry(), properties: f.properties });
      }
      return tileBuildings(tile, layer.extent, features);
    }));
    return buildingsWithin(perTile.flat(), area);
  } finally {
    clearTimeout(timer);
  }
}
