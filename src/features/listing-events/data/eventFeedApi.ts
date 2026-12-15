import { apiRequest } from '@/src/infrastructure/api';
import { thisWeekRange } from '../domain/thisWeekRange';

/**
 * Homes with an open house from now until the end of this Sunday, soonest first,
 * as the API sends them (the hook maps them with the properties feature's transform).
 */
export async function fetchOpenHousesThisWeek(limit: number, country: string | undefined, now: Date): Promise<unknown[]> {
  const { from, to } = thisWeekRange(now);
  const params = new URLSearchParams({
    openHouseFrom: from.toISOString(),
    openHouseTo: to.toISOString(),
    sortBy: 'events-soonest',
    limit: String(limit),
  });
  if (country && country !== 'any') params.set('country', country);
  const res = await apiRequest<{ properties: unknown[] }>(`/properties?${params.toString()}`);
  return res.properties;
}

/** Homes going to auction in the next `days` days, soonest first, as the API sends them. */
export async function fetchUpcomingAuctions(limit: number, country: string | undefined, days: number): Promise<unknown[]> {
  const params = new URLSearchParams({ auctionWithinDays: String(days), sortBy: 'events-soonest', limit: String(limit) });
  if (country && country !== 'any') params.set('country', country);
  const res = await apiRequest<{ properties: unknown[] }>(`/properties?${params.toString()}`);
  return res.properties;
}

/**
 * Homes with an open house or auction coming up near `position`, nearest
 * first, as the API sends them (each with its `distanceKm`). The caller rounds
 * the position (~1 km) before it leaves the device.
 */
export async function fetchNearbyEvents(position: { lat: number; lng: number }): Promise<Array<Record<string, unknown>>> {
  const params = new URLSearchParams({ lat: String(position.lat), lng: String(position.lng) });
  const res = await apiRequest<{ properties: Array<Record<string, unknown>> }>(`/properties/events/nearby?${params.toString()}`);
  return res.properties;
}
