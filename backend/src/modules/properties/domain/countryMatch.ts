/**
 * The country a search asks for, as listings store it.
 *
 * Listings store the English name ("Bosnia and Herzegovina"). The search page
 * keeps the key of its country list ("bosnia-herzegovina"), and older saved
 * searches hold the name. Both reduce to the same words.
 */
export const COUNTRY_NAMES: readonly string[] = [
  'Albania', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Greece', 'Kosovo', 'Montenegro', 'North Macedonia', 'Romania', 'Serbia',
];

/** Values that mean "no country chosen". */
const ANY_COUNTRY = new Set(['', 'any', 'all']);

const wordsOf = (country: string): string[] =>
  country
    .toLowerCase()
    .split(/[\s\-&]+/)
    .filter((word) => word && word !== 'and');

/** The stored name for a key or a name; null when no country is asked for, the text itself when it is not one of ours. */
export function countryNameOf(wanted: unknown): string | null {
  if (typeof wanted !== 'string') return null;
  const words = wordsOf(wanted).join(' ');
  if (ANY_COUNTRY.has(words)) return null;
  return COUNTRY_NAMES.find((name) => wordsOf(name).join(' ') === words) ?? wanted;
}

/** The one country whose name has all these words. "North" alone is a direction, not a country. */
export function countryNamedBy(words: readonly string[]): string | null {
  if (!words.some((word) => word !== 'north')) return null;
  const named = COUNTRY_NAMES.filter((name) => words.every((word) => wordsOf(name).includes(word)));
  return named.length === 1 ? named[0] : null;
}
