/**
 * The visitor's approximate position from the site's own Cloudflare function
 * (functions/visitor-location.ts): an IP lookup, rounded to ~1 km. Same
 * origin, not the API, so it is a plain fetch. Any failure — local dev without
 * the function, a network error, an odd answer — means "unknown" (null).
 */
export async function fetchApproximateLocation(): Promise<{ lat: number; lng: number } | null> {
  try {
    // eslint-disable-next-line no-restricted-syntax -- the site's own Cloudflare function, not our API
    const res = await fetch('/visitor-location', { headers: { Accept: 'application/json' }, credentials: 'omit' });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) return null;
    const body: unknown = await res.json();
    const loc = (body as { location?: { lat?: unknown; lng?: unknown } | null } | null)?.location;
    if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') return null;
    if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng) || Math.abs(loc.lat) > 90 || Math.abs(loc.lng) > 180) return null;
    return { lat: loc.lat, lng: loc.lng };
  } catch {
    return null;
  }
}
