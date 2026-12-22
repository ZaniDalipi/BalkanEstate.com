/** What a visitor typed → a pattern for stored text. */

import { escapeRegex } from '../../../utils/escapeRegex';

const MAX_TEXT = 100;

/** Letters that people type without their marks ("Nis" for "Niš"). */
const MARKED: Record<string, string> = {
  a: 'aáàâäă', c: 'cčćç', d: 'dđ', e: 'eéèëê', g: 'gğ', i: 'iíîï', n: 'nñ', o: 'oóöô', s: 'sšșş', t: 'tțţ', u: 'uúüû', z: 'zž',
};
const PLAIN = new Map(Object.entries(MARKED).flatMap(([plain, marked]) => [...marked].map((letter) => [letter, plain] as const)));

const lenient = (text: string): string =>
  [...text.toLowerCase()]
    .map((letter) => {
      const plain = PLAIN.get(letter);
      return plain ? `[${MARKED[plain]}]` : escapeRegex(letter);
    })
    .join('')
    .replace(/\s+/g, '\\s+');

/**
 * Matches stored text holding `raw`, or, when it names a place, any spelling
 * of that place. Null when there is nothing to look for.
 */
export function textPattern(raw: unknown, spellingsOf: (text: string) => string[]): RegExp | null {
  if (typeof raw !== 'string') return null;
  const text = raw.trim().slice(0, MAX_TEXT).trim();
  if (!text) return null;
  return new RegExp([...new Set([text, ...spellingsOf(text)].map(lenient))].join('|'), 'i');
}
