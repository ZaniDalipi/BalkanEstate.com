/**
 * The floor areas a search asks for: "120 m2", "under 80 sqm", "50-80 m²".
 *
 * Read before prices, and blanked out of what the price patterns see:
 * otherwise "under 80 sqm" is also €80,000 at most, and the "m" of
 * "under 100 m2" is a hundred million.
 */

/** Words that put a limit above a number, and below one: the same for sizes and prices. */
export const AT_MOST = String.raw`(?:under|below|less\s+than|up\s+to|max(?:imum)?|cheaper\s+than|deri)`;
export const AT_LEAST = String.raw`(?:over|above|more\s+than|from|at\s+least|min(?:imum)?|starting\s+at)`;

/** "80", "82.5", "1 200", "1.200". */
const NUMBER = String.raw`(\d{1,3}(?:[\s.,]\d{3})+(?!\d)|\d+(?:[.,]\d{1,2})?)`;
const UNIT = String.raw`\s*(?:m2|m²|sqm|sq\.?\s?m|square\s+met(?:er|re)s?)(?![\p{L}\p{N}])`;

const RANGE = new RegExp(String.raw`(?<![\d.,])(?:(?:between|${AT_LEAST})\s+)?${NUMBER}(?:${UNIT})?\s*(?:-|–|to|and)\s*(?:${AT_MOST}\s*)?${NUMBER}${UNIT}`, 'giu');
const ONE = new RegExp(String.raw`(?<![\d.,])(?:(${AT_MOST})\s*|${AT_LEAST}\s*)?${NUMBER}${UNIT}`, 'giu');

export interface SizesFound {
  min?: number;
  max?: number;
  /** Where they stand in the text. */
  spans: { start: number; end: number }[];
}

const readSize = (digits: string): number => Number(digits.replace(/[\s.,](?=\d{3}(?!\d))/g, '').replace(',', '.'));
const spanOf = (match: RegExpMatchArray) => ({ start: match.index ?? 0, end: (match.index ?? 0) + match[0].length });

export function readSizes(text: string): SizesFound {
  for (const match of text.matchAll(RANGE)) {
    const [min, max] = [readSize(match[1]), readSize(match[2])];
    if (min > 0 && max > min) return { min, max, spans: [spanOf(match)] };
  }

  const found: SizesFound = { spans: [] };
  for (const match of text.matchAll(ONE)) {
    const size = readSize(match[2]);
    if (!(size > 0)) continue;
    // "over 100 m2" and "100 m2" both read as a floor: people search for at
    // least this much space far more often than at most.
    if (match[1]) found.max = size;
    else found.min = size;
    found.spans.push(spanOf(match));
  }
  return found;
}
