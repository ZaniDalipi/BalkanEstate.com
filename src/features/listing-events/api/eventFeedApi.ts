import { apiRequest } from '@/src/shared/api';
import { transformBackendProperty } from '@/src/features/properties/api/propertyApi';
import type { Property } from '@/src/shared/types';
import { thisWeekRange } from '../utils/thisWeekRange';

/** Homes with an open house from now until the end of this Sunday, soonest first. */
export async function fetchOpenHousesThisWeek(limit: number, country: string | undefined, now: Date): Promise<Property[]> {
  const { from, to } = thisWeekRange(now);
  const params = new URLSearchParams({
    openHouseFrom: from.toISOString(),
    openHouseTo: to.toISOString(),
    sortBy: 'events-soonest',
    limit: String(limit),
  });
  if (country && country !== 'any') params.set('country', country);
  const res = await apiRequest<{ properties: unknown[] }>(`/properties?${params.toString()}`);
  return res.properties.map(transformBackendProperty);
}

/** Homes going to auction in the next `days` days, soonest first. */
export async function fetchUpcomingAuctions(limit: number, country: string | undefined, days: number): Promise<Property[]> {
  const params = new URLSearchParams({ auctionWithinDays: String(days), sortBy: 'events-soonest', limit: String(limit) });
  if (country && country !== 'any') params.set('country', country);
  const res = await apiRequest<{ properties: unknown[] }>(`/properties?${params.toString()}`);
  return res.properties.map(transformBackendProperty);
}

export type NearbyEventListing = Property & { distanceKm: number };

/**
 * Homes with an open house or auction coming up near `position`, nearest
 * first. The caller rounds the position (~1 km) before it leaves the device.
 */
export async function fetchNearbyEvents(position: { lat: number; lng: number }): Promise<NearbyEventListing[]> {
  const params = new URLSearchParams({ lat: String(position.lat), lng: String(position.lng) });
  const res = await apiRequest<{ properties: Array<Record<string, unknown>> }>(`/properties/events/nearby?${params.toString()}`);
  return res.properties.map((raw) => ({ ...transformBackendProperty(raw), distanceKm: Number(raw.distanceKm) }));
}
