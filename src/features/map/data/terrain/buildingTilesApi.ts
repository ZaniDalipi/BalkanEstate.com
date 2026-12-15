/**
 * OpenStreetMap building tiles from OpenFreeMap, a third-party tile host (not
 * our API), so the requests use plain fetch. Decoding the tiles needs the pbf
 * packages and happens in presentation/terrain/buildingsSource.
 */

/** OpenFreeMap's tile index: it names the current tile set's URLs. */
const TILE_INDEX = 'https://tiles.openfreemap.org/planet';

async function get(url: string, signal: AbortSignal): Promise<Response> {
  // eslint-disable-next-line no-restricted-syntax -- third-party (OpenFreeMap tiles), not our API
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response;
}

/** The current tile set's URL template ({z}/{x}/{y}). Rejects when the index names none. */
export async function fetchTileUrlTemplate(signal: AbortSignal): Promise<string> {
  const index = (await (await get(TILE_INDEX, signal)).json()) as { tiles?: unknown };
  const template = Array.isArray(index.tiles) && typeof index.tiles[0] === 'string' ? index.tiles[0] : null;
  if (!template) throw new Error('No tile URL in the index');
  return template;
}

/** One vector tile's bytes. */
export async function fetchTileBytes(url: string, signal: AbortSignal): Promise<ArrayBuffer> {
  return (await get(url, signal)).arrayBuffer();
}
