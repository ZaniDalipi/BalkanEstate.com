/**
 * The visitor's approximate position from Cloudflare's own IP lookup
 * (`request.cf`), rounded to ~1 km. No third party sees the address and
 * nothing is stored: the answer goes back only to the browser that asked.
 */

export interface ApproximateLocation {
  lat: number;
  lng: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

const coord = (raw: unknown): number | null => {
  const n = typeof raw === 'string' ? Number(raw) : raw;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** `request.cf` (latitude/longitude come as strings) → a position, or null. */
export function approximateLocation(cf: unknown): ApproximateLocation | null {
  if (!cf || typeof cf !== 'object') return null;
  const { latitude, longitude } = cf as Record<string, unknown>;
  const lat = coord(latitude);
  const lng = coord(longitude);
  if (lat === null || lng === null || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  // 0,0 is "unknown", not a place anyone browses from.
  if (lat === 0 && lng === 0) return null;
  return { lat: round2(lat), lng: round2(lng) };
}

/** JSON for one visitor: never cached by the CDN or shared between people. */
export function visitorLocationResponse(cf: unknown): Response {
  return new Response(JSON.stringify({ location: approximateLocation(cf) }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
