/** "Agents near here": which spot is meant, and how far around it to look. Pure. */

import { textPattern } from './textPattern';

export interface Point {
  lat: number;
  lng: number;
}

/** The place an agent search is about; a part that does not parse is left out. */
export interface Place {
  spot: Point | null;
  city: string | null;
  area: string | null;
  country: string | null;
}

const RINGS_M = [5_000, 15_000, 50_000] as const;
export const WIDEST_M = RINGS_M[RINGS_M.length - 1];
/** A ring with fewer agents than this is widened, so there is a choice. */
const ENOUGH = 3;

/** How far an agent counts as being who names the neighbourhood, or only the city, as theirs. */
export const SAME_AREA_M = 1_000;
export const SAME_CITY_M = 10_000;

const text = (raw: unknown): string | null => (typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 100) : null);

const point = (raw: unknown): Point | null => {
  const parts = typeof raw === 'string' ? raw.split(',') : [];
  if (parts.length !== 2 || parts.some((part) => part.trim() === '')) return null;
  const [lat, lng] = parts.map(Number);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

/** Null when the search names no place. */
export function placeOf(query: Record<string, unknown>): Place | null {
  const spot = point(query.near);
  const city = text(query.city);
  return spot || city ? { spot, city, area: text(query.area), country: text(query.country) } : null;
}

/** The closest ring that holds enough agents, else the closest that holds them all. */
export function ringFor(metres: readonly number[]): number {
  const wanted = Math.min(ENOUGH, metres.length);
  return RINGS_M.find((ring) => metres.filter((distance) => distance <= ring).length >= wanted) ?? WIDEST_M;
}

/** Matches a place as a whole entry ("Bar", "Bar, Montenegro"), never inside another name ("Barajevo"). */
export function wholePlace(name: string, spellingsOf: (text: string) => string[]): RegExp | null {
  const pattern = textPattern(name, spellingsOf);
  return pattern && new RegExp(`(?:^|[,;/(])\\s*(?:${pattern.source})\\s*(?:$|[,;/)])`, 'i');
}
