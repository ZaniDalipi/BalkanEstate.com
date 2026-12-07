import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { formatDMY } from '@/src/shared/utils/dmyDate';
import { formatOpenHouseWindow, openHouseWhen, type OpenHouseWhen } from '@/src/features/open-houses/utils/openHouseFormat';
import type { ListingEvent } from '../types';

/** "Sat 21/11/2026 · 18:00" in the viewer's clock — an auction is one moment. */
export function formatEventMoment(iso: string, lang: string, timeZone?: string): { day: string; time: string } {
  const locale = toIntlLocale(lang);
  const d = new Date(iso);
  return {
    day: `${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone }).format(d)} ${formatDMY(d, timeZone)}`,
    time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(d),
  };
}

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

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** The target has been reached. */
  done: boolean;
}

/** Time left until `target`, split for display. */
export function countdownParts(target: string, now: Date): CountdownParts {
  const ms = Date.parse(target) - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  const s = Math.floor(ms / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, done: false };
}

export interface EventPlace {
  address?: string;
  city?: string;
  country?: string;
  lat?: number;
  lng?: number;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** "Rruga X 12, Tirana, Albania": the text, plus the city and country it doesn't already name. */
function placeText(text: string, p: EventPlace): string {
  const folded = fold(text);
  return [text, ...[p.city, p.country].filter((x): x is string => !!x && !folded.includes(fold(x)))].join(', ');
}

/**
 * Where to send people for an event: an in-person auction's own venue, else the home's street address,
 * else its pin, else its city. The street address beats the pin, which may only mark the city.
 */
export function eventDestination(event: ListingEvent, p: EventPlace): string | null {
  const venue = event.kind === 'auction' && event.mode === 'in_person' ? event.location?.trim() : '';
  if (venue) return placeText(venue, p);
  const address = p.address?.trim();
  if (address) return placeText(address, p);
  if (p.lat != null && p.lng != null && Number.isFinite(p.lat) && Number.isFinite(p.lng)) return `${p.lat},${p.lng}`;
  const city = [p.city, p.country].filter(Boolean).join(', ');
  return city || null;
}

/** Google Maps directions to a place (works on phones and desktop). */
export function directionsUrl(destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/** Only http(s) links are ever rendered as a link (the server checks too). */
export function safeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
