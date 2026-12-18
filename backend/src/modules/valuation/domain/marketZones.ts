/**
 * Market segmentation that distance alone gets wrong.
 *
 * Two flats 600 m apart can sit in different markets: one on the Ohrid
 * lakefront, one inland; one in Tirana's Blloku, one outside it. A zone gives a
 * point a *segment key*; comparable search keeps to the subject's segment and
 * only crosses into another when there is not enough evidence, which is then
 * reported as a limitation and widens the range.
 *
 * The geometry is approximate seed configuration (hand-traced, ±100 m), not
 * survey data. It is meant to be reviewed and extended by people who know each
 * market; the admin market config can disable segmentation per country.
 */

type LatLng = readonly [number, number];

export interface ShorelineZone {
  kind: 'shoreline';
  id: string;
  cityId: string;
  /** Polyline along the water's edge. */
  line: readonly LatLng[];
  /** Distance bands from the water, in metres: waterfront ≤ first, near ≤ second. */
  bands: readonly [number, number];
}

export interface DistrictZone {
  kind: 'district';
  id: string;
  cityId: string;
  polygon: readonly LatLng[];
}

export type MarketZone = ShorelineZone | DistrictZone;

export const MARKET_ZONES: readonly MarketZone[] = [
  {
    kind: 'shoreline', id: 'mk-ohrid-lake', cityId: 'mk-ohrid', bands: [250, 900],
    line: [[41.1055, 20.7865], [41.1098, 20.7905], [41.1118, 20.7952], [41.1135, 20.8005], [41.1160, 20.8060], [41.1200, 20.8120], [41.1265, 20.8170], [41.1330, 20.8205]],
  },
  {
    kind: 'shoreline', id: 'al-sarande-coast', cityId: 'al-sarande', bands: [200, 800],
    line: [[39.8800, 19.9850], [39.8770, 19.9950], [39.8745, 20.0030], [39.8730, 20.0100], [39.8695, 20.0170], [39.8640, 20.0230]],
  },
  {
    kind: 'shoreline', id: 'me-budva-coast', cityId: 'me-budva', bands: [250, 900],
    line: [[42.2760, 18.8330], [42.2780, 18.8380], [42.2820, 18.8420], [42.2860, 18.8480], [42.2880, 18.8560], [42.2900, 18.8640], [42.2950, 18.8720]],
  },
  {
    kind: 'district', id: 'al-tirana-blloku', cityId: 'al-tirana',
    polygon: [[41.3228, 19.8118], [41.3228, 19.8215], [41.3162, 19.8215], [41.3162, 19.8118]],
  },
  {
    kind: 'district', id: 'mk-skopje-centar', cityId: 'mk-skopje',
    polygon: [[42.0030, 21.4150], [42.0030, 21.4460], [41.9880, 21.4460], [41.9880, 21.4150]],
  },
];

const METRES_PER_DEG_LAT = 111_320;

/** Local equirectangular projection, accurate to well under 1% at city scale. */
const project = (p: LatLng, refLat: number): [number, number] => [
  p[1] * METRES_PER_DEG_LAT * Math.cos((refLat * Math.PI) / 180),
  p[0] * METRES_PER_DEG_LAT,
];

export function distanceToPolylineMetres(point: LatLng, line: readonly LatLng[]): number {
  const refLat = point[0];
  const [px, py] = project(point, refLat);
  let best = Number.POSITIVE_INFINITY;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, ay] = project(line[i - 1], refLat);
    const [bx, by] = project(line[i], refLat);
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    if (d < best) best = d;
  }
  return best;
}

export function pointInPolygon(point: LatLng, polygon: readonly LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [yi, xi] = polygon[i];
    const [yj, xj] = polygon[j];
    const crosses = yi > point[0] !== yj > point[0] && point[1] < ((xj - xi) * (point[0] - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

/**
 * The market segment of a point in a city: e.g. "mk-ohrid-lake:waterfront",
 * "al-tirana-blloku:inside", or null where no zone is configured.
 */
export function segmentOf(cityId: string | undefined, lat?: number, lng?: number): string | null {
  if (!cityId || lat === undefined || lng === undefined) return null;
  const parts: string[] = [];
  for (const zone of MARKET_ZONES) {
    if (zone.cityId !== cityId) continue;
    if (zone.kind === 'shoreline') {
      const d = distanceToPolylineMetres([lat, lng], zone.line);
      const band = d <= zone.bands[0] ? 'waterfront' : d <= zone.bands[1] ? 'near-water' : 'inland';
      parts.push(`${zone.id}:${band}`);
    } else {
      parts.push(`${zone.id}:${pointInPolygon([lat, lng], zone.polygon) ? 'inside' : 'outside'}`);
    }
  }
  return parts.length > 0 ? parts.join('|') : null;
}
