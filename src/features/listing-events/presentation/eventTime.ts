import { formatOpenHouseWindow, openHouseWhen, type OpenHouseWhen } from '@/src/features/open-houses';
import { formatEventMoment } from '../domain/eventFormat';
import type { ListingEvent } from '../domain/listingEvent';

// These two build on the open-houses feature's formatting, which domain/ may
// not import (another feature is reached only through its public entry).

/** Day and time text for any event: a span for open houses, a moment for auctions. */
export function eventWhen(e: ListingEvent, lang: string, timeZone?: string): { day: string; time: string } {
  return e.kind === 'openHouse'
    ? formatOpenHouseWindow(e.startsAt, e.endsAt, lang, timeZone)
    : formatEventMoment(e.startsAt, lang, timeZone);
}

/** now / today / tomorrow, or null — for both kinds. */
export function eventRelative(e: ListingEvent, now: Date): OpenHouseWhen {
  const end = e.endsAt ?? new Date(Date.parse(e.startsAt) + 60 * 60 * 1000).toISOString();
  return openHouseWhen(e.startsAt, end, now);
}
