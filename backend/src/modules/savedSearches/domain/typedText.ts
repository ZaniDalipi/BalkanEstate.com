/**
 * What a saved search's typed text asks the database for: every word, and the
 * country it names. The same reading as `databaseText` and `countryNamed` in
 * `src/features/search/domain/databaseSearch.ts`; the shared examples in
 * `savedSearchQueries.json` hold the two together.
 */
import { foldPlaceName } from '../../../services/placeAddress';
import { countryNamedBy, COUNTRY_NAMES } from '../../properties';

/** Words the search page ignores: every listing is a property in a place. */
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'in', 'at', 'on', 'of', 'for', 'to', 'and', 'with', 'near', 'me', 'my',
  'property', 'properties', 'listing', 'listings', 'estate', 'real', 'buy', 'sale', 'sell', 'rent', 'rental',
  'ne', 'na', 'u', 'v', 'vo', 'se', 'te', 'на', 'у', 'в', 'во', 'се', 'те',
]);
const COUNTRY_WORDS = new Set(COUNTRY_NAMES.flatMap((name) => foldPlaceName(name).split(' ')));

/** Folded for comparing; other scripts are left as they are, in lower case. */
const fold = (word: string): string => foldPlaceName(word) || word.toLowerCase();

export interface TypedText {
  /** For the text index; null when there is nothing to look up. */
  text: string | null;
  /** The name of the country the words are about, if they name one. */
  country: string | null;
}

export function readTypedText(query: string): TypedText {
  const phrases = [...query.matchAll(/"([^"]+)"/g)].map((match) => match[1].trim()).filter(Boolean);
  const unquoted = query.replace(/"[^"]*"/g, ' ');
  const excluded = [...unquoted.matchAll(/(?:^|\s)-([\p{L}\p{N}]+)/gu)].map((match) => match[1]);
  const words = unquoted.replace(/(?:^|\s)-[\p{L}\p{N}-]+/gu, ' ').split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1);

  const countryWords = words.map(fold).filter((word) => COUNTRY_WORDS.has(word) && word !== 'and');
  const wanted = [...words.filter((word) => !STOP_WORDS.has(fold(word)) && !COUNTRY_WORDS.has(fold(word))), ...phrases];
  return {
    // The text index can only leave words out of an answer that something is asked for.
    text: wanted.length > 0 ? [...wanted.map((word) => `"${word}"`), ...excluded.map((word) => `-${word}`)].join(' ') : null,
    country: countryNamedBy(countryWords),
  };
}
