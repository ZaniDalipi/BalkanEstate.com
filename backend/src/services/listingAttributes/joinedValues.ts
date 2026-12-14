/**
 * Values that pack several things into one text field, the way WordPress
 * exports (WP All Export) and many agency feeds write them:
 *
 *   "https://a.jpg|https://b.jpg"                 several photo URLs
 *   "Centralno grijanje|Drveni parket"            several terms
 *   "Stambeni prostori>Stanovi|Zemljišta>Oranice" category paths (parent>child)
 *   "45.6611062,18.778578,12"                     latitude, longitude, map zoom
 */

/** Photo URLs in a text: one URL, or several joined by |, comma, semicolon or whitespace. */
export const splitJoinedUrls = (text: string): string[] => {
  const t = text.trim();
  if (!t) return [];
  // Split only right before another URL, so commas inside one URL survive.
  return t.split(/\s*[|,;\s]\s*(?=https?:\/\/)/i).map((u) => u.trim()).filter(Boolean);
};

/**
 * The first web link in a value: a plain URL, or one inside a serialized
 * WordPress option ('a:1:{…s:28:"https://youtu.be/z87lcdaLQZQ";}').
 */
export const firstUrlIn = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  return value.match(/https?:\/\/[^\s"'<>|]+/i)?.[0];
};

/** Terms joined by | ("Balkon|Lift"); one term when nothing is joined. */
export const splitJoinedList = (text: string): string[] =>
  text.split('|').map((s) => s.trim()).filter(Boolean);

/**
 * The terms of category paths, most specific first:
 * "Stambeni prostori>Stanovi|Stambeni prostori>Urbane vile" →
 * ["Stanovi", "Urbane vile", "Stambeni prostori"].
 */
export const taxonomyTerms = (text: string): string[] => {
  const paths = splitJoinedList(text).map((p) => p.split('>').map((s) => s.trim()).filter(Boolean));
  const depth = Math.max(0, ...paths.map((p) => p.length));
  const out: string[] = [];
  for (let level = depth - 1; level >= 0; level -= 1) {
    for (const p of paths) if (p[level] && !out.includes(p[level])) out.push(p[level]);
  }
  return out;
};

export interface LatLng { lat: number; lng: number }

const COORDINATE_PAIR_RE = /^\s*\(?\s*(-?\d{1,3}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)\s*\)?\s*(?:[,;]\s*\d{1,2}\s*)?$/;

/** "45.66,18.77" or "45.66, 18.77, 12" (with a map zoom) → coordinates; anything else → undefined. */
export const coordinatePairOf = (text: string): LatLng | undefined => {
  const m = text.match(COORDINATE_PAIR_RE);
  if (!m) return undefined;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return undefined;
  return { lat, lng };
};
