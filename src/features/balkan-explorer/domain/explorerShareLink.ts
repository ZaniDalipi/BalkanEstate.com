import { findExplorerCountry } from './explorerCountries';

/** The query parameter that carries the explorer's country, e.g. `/en/?country=albania`. */
export const COUNTRY_PARAM = 'country';
/** The section's element id: shared links end in `#explore-balkans` so they open on the map. */
export const EXPLORER_SECTION_ID = 'explore-balkans';

/** The country a link opens on, or null when it names none we cover. */
export function countryFromSearch(search: string): string | null {
  return findExplorerCountry(new URLSearchParams(search).get(COUNTRY_PARAM))?.key ?? null;
}

/** `search` with the country set (or removed), every other parameter kept as it was. */
export function searchWithCountry(search: string, countryKey: string | null): string {
  const params = new URLSearchParams(search);
  if (countryKey) params.set(COUNTRY_PARAM, countryKey);
  else params.delete(COUNTRY_PARAM);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/** The full link to share for a country: this page, with that country chosen and the explorer in view. */
export function countryShareUrl(location: { origin: string; pathname: string; search: string }, countryKey: string, sectionId: string): string {
  return `${location.origin}${location.pathname}${searchWithCountry(location.search, countryKey)}#${sectionId}`;
}
