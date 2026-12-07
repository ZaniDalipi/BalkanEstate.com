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

export interface DirectionsPlace {
  /** Where an in-person auction is held, when it isn't at the home. */
  venue?: string;
  address?: string;
  city?: string;
  country?: string;
  lat?: number;
  lng?: number;
}

const clean = (v: string | undefined) => (v ?? '').trim();
const sameText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;

/**
 * Where "Directions" should take the visitor: the auction venue, else the
 * home's street address (with its city and country so the map finds the right
 * street), else its pin. An address that is only the city name counts as no
 * address, so a vague one never wins over the pin. Null when nothing is known.
 */
export function directionsDestination(p: DirectionsPlace): string | null {
  const venue = clean(p.venue);
  if (venue) return venue;
  const address = clean(p.address);
  const city = clean(p.city);
  const country = clean(p.country);
  if (address && !sameText(address, city) && !sameText(address, country)) {
    const parts = [address];
    if (city && !address.toLowerCase().includes(city.toLowerCase())) parts.push(city);
    if (country && !address.toLowerCase().includes(country.toLowerCase())) parts.push(country);
    return parts.join(', ');
  }
  if (typeof p.lat === 'number' && typeof p.lng === 'number' && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0)) {
    return `${p.lat},${p.lng}`;
  }
  return null;
}

/** Google Maps directions (works on phones and desktop), or null with nowhere to go. */
export function directionsUrl(place: DirectionsPlace): string | null {
  const destination = directionsDestination(place);
  return destination ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}` : null;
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
