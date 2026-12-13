import type { Property } from '@/src/shared/types';
import type { EventSource, ListingEvent } from './listingEvent';
import { nextListingEvent } from './listingEvents';

/** A listing with an event coming up, and how far it is from the visitor. */
export type NearbyEventListing = Property & { distanceKm: number };

/** About 1 km: enough to find homes nearby, not enough to pinpoint anyone. */
export function roundPosition(p: { lat: number; lng: number }): { lat: number; lng: number } {
  const r = (n: number) => Math.round(n * 100) / 100;
  return { lat: r(p.lat), lng: r(p.lng) };
}

/** One event of one listing — what "already shown" remembers. */
export const nearbyEventKey = (listingId: string, e: ListingEvent): string => `${listingId}:${e.kind}:${e.startsAt}`;

export interface NearbyPick<T> {
  listing: T;
  event: ListingEvent;
  key: string;
}

/**
 * The nearest listing whose next event is still on and hasn't been shown to
 * this visitor. `listings` comes nearest first from the server.
 */
export function pickNearbyEvent<T extends EventSource & { id: string }>(
  listings: T[],
  seen: ReadonlySet<string>,
  now: Date,
): NearbyPick<T> | null {
  for (const listing of listings) {
    const event = nextListingEvent(listing, now);
    if (!event) continue;
    const key = nearbyEventKey(listing.id, event);
    if (!seen.has(key)) return { listing, event, key };
  }
  return null;
}
