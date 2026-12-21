/**
 * Does a listing belong to the country a search asks for?
 *
 * Listings store the English name ("Bosnia and Herzegovina"). The search page
 * saves the key of its country list ("bosnia-herzegovina"), and older searches
 * hold the name. Both reduce to the same words, so no country table is needed.
 */

/** Values that mean "no country chosen". */
const ANY_COUNTRY = new Set(['', 'any', 'all']);

const countryWords = (country: string): string =>
  country
    .toLowerCase()
    .split(/[\s\-&]+/)
    .filter((word) => word && word !== 'and')
    .join(' ');

export function matchesCountry(listingCountry: string | null | undefined, wanted: string | null | undefined): boolean {
  const wantedWords = countryWords(wanted ?? '');
  return ANY_COUNTRY.has(wantedWords) || countryWords(listingCountry ?? '') === wantedWords;
}
