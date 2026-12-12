/**
 * Overpass JSON → GeoJSON.
 *
 * Relations (multipolygons, admin boundaries) are stitched from their member
 * ways; closed ways become single polygons. Unnamed shapes are dropped: every
 * shape on the map carries a name label.
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export interface OSMNode {
  lat: number;
  lon: number;
}

interface OverpassMember {
  type: string;
  ref: number;
  role: string;
  geometry?: OSMNode[];
}

export interface OverpassRelation {
  type: 'relation';
  id: number;
  tags: Record<string, string>;
  members: OverpassMember[];
}

/** A closed way — how most neighbourhood areas are mapped. */
export interface OverpassWay {
  type: 'way';
  id: number;
  tags?: Record<string, string>;
  geometry?: OSMNode[];
}

/** A point — how most neighbourhoods are mapped. */
export interface OverpassNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

export type OverpassElement = OverpassRelation | OverpassWay | OverpassNode;

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: Array<Array<[number, number]>>;
}

export interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: Array<Array<Array<[number, number]>>>;
}

export interface GeoJSONFeature {
  type: 'Feature';
  id?: string | number;
  properties: Record<string, unknown>;
  geometry: GeoJSONPolygon | GeoJSONMultiPolygon;
}

export interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

// ── Overpass → GeoJSON conversion ────────────────────────────────────────────

function toCoord(node: OSMNode): [number, number] {
  return [node.lon, node.lat];
}

/**
 * Stitch a list of ways (coordinate arrays) into a single closed ring.
 * Handles cases where ways share endpoints and need to be ordered.
 */
function stitchWays(ways: Array<Array<[number, number]>>): Array<[number, number]> | null {
  if (ways.length === 0) return null;
  if (ways.length === 1) {
    const w = ways[0];
    if (w.length < 3) return null;
    const closed = [...w];
    if (closed[0][0] !== closed[closed.length - 1][0] || closed[0][1] !== closed[closed.length - 1][1]) {
      closed.push(closed[0]);
    }
    return closed;
  }

  const ring: Array<[number, number]> = [...ways[0]];
  const remaining = ways.slice(1).map(w => [...w] as Array<[number, number]>);
  const EPS = 1e-7;

  while (remaining.length > 0) {
    const tail = ring[ring.length - 1];
    const head = ring[0];

    // Close if ring head ≈ tail
    if (Math.abs(tail[0] - head[0]) < EPS && Math.abs(tail[1] - head[1]) < EPS) break;

    let found = false;
    for (let i = 0; i < remaining.length; i++) {
      const w = remaining[i];
      const wHead = w[0];
      const wTail = w[w.length - 1];

      if (Math.abs(wHead[0] - tail[0]) < EPS && Math.abs(wHead[1] - tail[1]) < EPS) {
        ring.push(...w.slice(1));
        remaining.splice(i, 1);
        found = true;
        break;
      }
      if (Math.abs(wTail[0] - tail[0]) < EPS && Math.abs(wTail[1] - tail[1]) < EPS) {
        ring.push(...[...w].reverse().slice(1));
        remaining.splice(i, 1);
        found = true;
        break;
      }
    }
    if (!found) break;
  }

  // Ensure ring is closed
  const head = ring[0];
  const tail = ring[ring.length - 1];
  if (Math.abs(head[0] - tail[0]) > EPS || Math.abs(head[1] - tail[1]) > EPS) {
    ring.push(head);
  }

  return ring.length >= 4 ? ring : null;
}

/** Convert one Overpass relation to a GeoJSON Feature */
export function relationToFeature(rel: OverpassRelation): GeoJSONFeature | null {
  // Every polygon on this map carries a permanent name label, so an unnamed
  // area has nothing to say — better omitted than labelled "Region 12345".
  const relName = rel.tags.name ?? rel.tags['name:en'] ?? rel.tags['name:latin'];
  if (!relName?.trim()) return null;

  const outerBuckets: Map<number, Array<[number, number]>> = new Map();
  const innerWays: Array<Array<[number, number]>> = [];

  let wayIndex = 0;
  for (const m of rel.members) {
    if (m.type !== 'way' || !m.geometry || m.geometry.length < 2) continue;
    const coords = m.geometry.map(toCoord);
    if (m.role === 'outer') {
      outerBuckets.set(wayIndex++, coords);
    } else if (m.role === 'inner') {
      innerWays.push(coords);
    }
  }

  if (outerBuckets.size === 0) return null;

  // Greedily stitch outer ways into rings
  const allOuter = [...outerBuckets.values()];
  const outerRings: Array<Array<[number, number]>> = [];
  const unused = [...allOuter];

  while (unused.length > 0) {
    const start = unused.shift()!;
    const ringWays: Array<Array<[number, number]>> = [start];
    const EPS = 1e-7;

    let extended = true;
    while (extended && unused.length > 0) {
      extended = false;
      const tail = ringWays[ringWays.length - 1];
      const tailPt = tail[tail.length - 1];
      const headPt = ringWays[0][0];
      if (Math.abs(tailPt[0] - headPt[0]) < EPS && Math.abs(tailPt[1] - headPt[1]) < EPS) break;

      for (let i = 0; i < unused.length; i++) {
        const w = unused[i];
        const wH = w[0];
        const wT = w[w.length - 1];
        if (Math.abs(wH[0] - tailPt[0]) < EPS && Math.abs(wH[1] - tailPt[1]) < EPS) {
          ringWays.push(w);
          unused.splice(i, 1);
          extended = true;
          break;
        }
        if (Math.abs(wT[0] - tailPt[0]) < EPS && Math.abs(wT[1] - tailPt[1]) < EPS) {
          ringWays.push([...w].reverse());
          unused.splice(i, 1);
          extended = true;
          break;
        }
      }
    }

    const ring = stitchWays(ringWays);
    if (ring) outerRings.push(ring);
  }

  if (outerRings.length === 0) return null;

  // Build inner holes (simplified: stitch all inner ways into one ring)
  const innerRings: Array<Array<[number, number]>> = [];
  if (innerWays.length > 0) {
    const inner = stitchWays(innerWays);
    if (inner) innerRings.push(inner);
  }

  const geometry: GeoJSONPolygon | GeoJSONMultiPolygon =
    outerRings.length === 1
      ? { type: 'Polygon', coordinates: [outerRings[0], ...innerRings] }
      : { type: 'MultiPolygon', coordinates: outerRings.map((o, i) => [o, ...(i === 0 ? innerRings : [])]) };

  // Collect all name-related tags
  const nameTags = Object.fromEntries(Object.entries(rel.tags).filter(([k]) => k.startsWith('name')));

  return {
    type: 'Feature',
    id: rel.id,
    properties: {
      osm_id: rel.id,
      name: relName,
      name_en: rel.tags['name:en'] ?? rel.tags['name:latin'] ?? null,
      admin_level: rel.tags.admin_level ? parseInt(rel.tags.admin_level, 10) : null,
      // Without this a place=suburb relation read as an admin boundary.
      place: rel.tags.place ?? null,
      wikipedia: rel.tags.wikipedia ?? null,
      wikidata: rel.tags.wikidata ?? null,
      ...nameTags,
    },
    geometry,
  };
}

/**
 * Convert one closed way to a Feature.
 *
 * Neighbourhoods are usually mapped as a single closed way rather than a
 * multipolygon relation, so skipping ways loses most of them.
 */
export function wayToFeature(way: OverpassWay): GeoJSONFeature | null {
  if (!way.geometry || way.geometry.length < 4) return null;

  const tags = way.tags ?? {};
  const wayName = tags.name ?? tags['name:en'] ?? tags['name:latin'];
  if (!wayName?.trim()) return null;

  const ring = way.geometry.map(toCoord);
  const first = ring[0];
  const last = ring[ring.length - 1];
  // An unclosed way is a line, not an area — closing it would invent geometry.
  if (Math.abs(first[0] - last[0]) > 1e-9 || Math.abs(first[1] - last[1]) > 1e-9) return null;

  const nameTags = Object.fromEntries(Object.entries(tags).filter(([k]) => k.startsWith('name')));

  return {
    type: 'Feature',
    id: way.id,
    properties: {
      osm_id: way.id,
      name: wayName,
      name_en: tags['name:en'] ?? tags['name:latin'] ?? null,
      admin_level: tags.admin_level ? parseInt(tags.admin_level, 10) : null,
      place: tags.place ?? null,
      wikipedia: tags.wikipedia ?? null,
      wikidata: tags.wikidata ?? null,
      ...nameTags,
    },
    geometry: { type: 'Polygon', coordinates: [ring] },
  };
}

export function overpassToGeoJSON(elements: OverpassElement[]): GeoJSONFeatureCollection {
  const features: GeoJSONFeature[] = [];
  for (const el of elements) {
    const f = el.type === 'relation'
      ? relationToFeature(el)
      : el.type === 'way'
        ? wayToFeature(el)
        : null;
    if (f) features.push(f);
  }
  return { type: 'FeatureCollection', features };
}
