/** Reads what was typed into the things a listing must satisfy. Pure. */

import { foldText, isStopWord } from '@/src/shared/search';
import { isFiller, LIMIT, MONEY, RANGE, SIZE } from './numberWords';
import { EUR, M2, tidyText } from './searchText';

export type Requirement =
  | { kind: 'word'; word: string }
  /** A number of something: "2 bedrooms", "floor 3", "at least 2 bathrooms". */
  | { kind: 'count'; word: string; min: number; max: number }
  | { kind: 'price' | 'area'; min: number; max: number };

export interface PortfolioQuery {
  /** All of what was typed, folded. */
  whole: string;
  requirements: Requirement[];
  /** `"quoted"` words, together and in this order. */
  phrases: string[];
  /** `-left out`. */
  exclusions: string[];
}

export const MAX_QUERY = 200;
const PHRASE = /["“”„]([^"“”„]+)["“”„]/g;
const EXCLUDED = /(^|\s)-(?=\p{L})([\p{L}\p{N}]+)/gu;
/** Said on their own these are filler for the shared search; here they tell rentals from homes for sale. */
const KEPT = new Set(['rent', 'rental', 'sale']);

/** A number with no unit: a size only when it says so, an amount of money when it can be one. */
const limit = (min: number, max: number, unit: string | undefined): Requirement => ({ kind: unit === M2 ? 'area' : 'price', min, max });

export function readPortfolioQuery(raw: string, countWords: ReadonlySet<string>): PortfolioQuery {
  const phrases: string[] = [];
  const exclusions: string[] = [];
  const requirements: Requirement[] = [];

  const typed = raw
    .slice(0, MAX_QUERY)
    .replace(PHRASE, (_, phrase: string) => (phrases.push(tidyText(phrase)), ' '))
    .replace(EXCLUDED, (_, before: string, word: string) => (exclusions.push(foldText(word)), before));
  const whole = tidyText(typed);

  // "2+ rooms" is "at least 2 rooms"; "100-150k" is "100k to 150k".
  const spelled = typed
    .replace(/(\d)\s*[-–—]\s*(\d+(?:[.,]\d+)?)\s*([kкmм])(?![\p{L}\p{N}])/giu, '$1$3 upto $2$3')
    .replace(/(\d\s*(?:€|eur|m2|m²|[kк])?)\s*[-–—]\s*(?=€?\s*\d)/giu, '$1 upto ')
    .replace(/(\d+)\s*\+(?!\s*\d)/g, ' min $1 ');
  let left = ` ${tidyText(spelled)} `;

  const isCount = (word: string | undefined): word is string =>
    word !== undefined && (countWords.has(word) || (word.length >= 5 && [...countWords].some((known) => known.startsWith(stem(word)))));
  /** The word right after a match, when it says what the number counts. */
  const countedAfter = (after: string) => {
    const word = after.trim().split(' ')[0];
    return isCount(word) ? word : undefined;
  };

  left = left.replace(RANGE, (match: string, low: string, lowUnit: string, high: string, highUnit: string, at: number, all: string) => {
    const [min, max] = [Number(low), Number(high)];
    const counted = max < 100 && !lowUnit && !highUnit && countedAfter(all.slice(at + match.length));
    if (min >= max || (max < 100 && !counted && !highUnit)) return match;
    requirements.push(counted ? { kind: 'count', word: counted, min, max } : limit(min, max, highUnit ?? lowUnit));
    return '';
  });
  left = left.replace(LIMIT, (match: string, most: string | undefined, _least: string, digits: string, unit: string, at: number, all: string) => {
    const value = Number(digits);
    const counted = value < 100 && !unit && countedAfter(all.slice(at + match.length));
    if (value < 100 && !counted && !unit) return match;
    const [min, max] = most ? [0, value] : [value, Infinity];
    requirements.push(counted ? { kind: 'count', word: counted, min: most ? 1 : min, max } : limit(min, max, unit));
    return '';
  });
  left = left.replace(SIZE, (_, digits: string) => (requirements.push({ kind: 'area', min: Number(digits), max: Number(digits) }), ''));
  left = left.replace(MONEY, (_, before?: string, after?: string) => ` ${before ?? after} `);

  const words = left.split(' ').filter((word) => word && word !== EUR);
  const used = new Set<number>();
  words.forEach((word, at) => {
    if (!/^\d{1,2}$/.test(word)) return;
    const free = [at + 1, at - 1].filter((index) => !used.has(index) && words[index]);
    const beside = free.find((index) => countWords.has(words[index])) ?? free.find((index) => isCount(words[index]));
    if (beside === undefined) return;
    used.add(at).add(beside);
    requirements.push({ kind: 'count', word: words[beside], min: Number(word), max: Number(word) });
  });

  const plain = words.filter((_, at) => !used.has(at));
  const telling = plain.filter((word) => KEPT.has(word) || (!isStopWord(word) && !isFiller(word)));
  const nothingElse = requirements.length + phrases.length + exclusions.length === 0;
  for (const word of telling.length > 0 || !nothingElse ? telling : plain) requirements.push({ kind: 'word', word });

  return { whole, requirements, phrases, exclusions };
}

/** Without its ending, so "spavaća" finds "spavaće" and "Tirana" finds "Tiranë". */
export const stem = (word: string): string => (word.length >= 4 && !/\d/.test(word) ? word.slice(0, -1) : word);

export const saysSomething = ({ requirements, phrases, exclusions }: PortfolioQuery): boolean =>
  requirements.length + phrases.length + exclusions.length > 0;
