/**
 * OpenStreetMap's Overpass API, for the places near a property in the 3D view.
 * A third-party service, not our API, so the request uses plain fetch.
 */
import type { OverpassElement } from '../domain/nearbyPois';

/** The elements an Overpass QL query finds; null when the server answers with an error status. */
export async function fetchOverpassElements(query: string, timeoutMs = 30000): Promise<OverpassElement[] | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  // eslint-disable-next-line no-restricted-syntax -- third-party (Overpass), not our API
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    signal: controller.signal,
  });
  clearTimeout(timeoutId);
  if (!response.ok) return null;
  const data = (await response.json()) as { elements?: OverpassElement[] };
  return data.elements || [];
}
