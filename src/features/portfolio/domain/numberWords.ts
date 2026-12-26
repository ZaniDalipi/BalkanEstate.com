/** "under", "from" and "to" as people type them in the site's languages, folded. */

import { foldText } from '@/src/shared/search';

const alternatives = (words: string[]): string =>
  [...new Set(words.map(foldText))].sort((a, b) => b.length - a.length).join('|');

const AT_MOST = alternatives([
  'under', 'below', 'less than', 'up to', 'upto', 'max', 'maximum', 'cheaper than', 'smaller than', 'at most', 'before',
  'nën', 'deri', 'deri në', 'më pak se', 'maksimum',
  'ispod', 'manje od', 'najviše', 'do', 'jeftinije od',
  'под', 'до', 'помалку од', 'најмногу', 'по-малко от', 'най-много',
  'κάτω από', 'λιγότερο από', 'έως', 'μέχρι',
  'sub', 'până la', 'mai puțin de', 'cel mult', 'maxim',
]);
const AT_LEAST = alternatives([
  'over', 'above', 'more than', 'at least', 'min', 'minimum', 'from', 'starting at', 'bigger than', 'larger than', 'after',
  'mbi', 'nga', 'më shumë se', 'të paktën', 'minimumi',
  'iznad', 'preko', 'od', 'više od', 'najmanje',
  'над', 'од', 'повеќе од', 'најмалку', 'от', 'повече от', 'поне', 'най-малко',
  'πάνω από', 'από', 'περισσότερο από', 'τουλάχιστον',
  'peste', 'de la', 'mai mult de', 'cel puțin',
]);
const JOIN = alternatives(['upto', 'to', 'and', 'do', 'deri', 'deri në', 'dhe', 'i', 'и', 'до', 'έως', 'μέχρι', 'και', 'la', 'până la', 'și']);

const NUMBER = '(\\d+)(?: (m2|eur))?';

/** `100 000 to 200 000`: two numbers, and what either is counted in. */
export const RANGE = new RegExp(`(?<= )(?:(?:between|izmedju|midis|ndermjet|${AT_LEAST}) )?${NUMBER} (?:${JOIN}) ${NUMBER}(?= )`, 'g');
export const LIMIT = new RegExp(`(?<= )(?:(${AT_MOST})|(${AT_LEAST})) (?:eur )?${NUMBER}(?= )`, 'g');
export const SIZE = /(?<= )(\d+) m2(?= )/g;
export const MONEY = /(?<= )(?:(\d+) eur|eur (\d+))(?= )/g;

/** Small words with nothing to look for, on top of the shared English and local ones. */
const FILLER = new Set(
  ['or', 'is', 'has', 'by', 'sa', 'so', 's', 'cu', 'si', 'i', 'dhe', 'ose', 'ili', 'или', 'и', 'με', 'και', 'για', 'per', 'për', 'za', 'за', 'pentru', 'de', 'su', 'со', 'с', 'σε', 'στο', 'στη', 'eur', 'm2'].map(foldText),
);
export const isFiller = (word: string): boolean => FILLER.has(word);
