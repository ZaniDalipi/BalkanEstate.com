/** Country codes the geocoder is narrowed to, by the country names agencies store. */
export const BALKAN_COUNTRY_CODES: Readonly<Record<string, string>> = {
  'Serbia': 'RS', 'Kosovo': 'XK', 'Albania': 'AL', 'North Macedonia': 'MK',
  'Bosnia and Herzegovina': 'BA', 'Montenegro': 'ME', 'Croatia': 'HR',
  'Slovenia': 'SI', 'Bulgaria': 'BG', 'Romania': 'RO', 'Greece': 'GR',
};

export interface GeocodeQuery {
  query: string;
  countryCode?: string;
}

/** What to ask the geocoder for a city and country; null when there is too little to search. */
export const geocodeQuery = (city?: string, country?: string): GeocodeQuery | null => {
  const c = city?.trim();
  const k = country?.trim();
  const query = [c, k].filter(Boolean).join(', ');
  if (query.length < 3) return null;
  return { query, countryCode: k ? BALKAN_COUNTRY_CODES[k] : undefined };
};

/** The geocoder's best hit as a position. */
export const firstHitPosition = (results: readonly { lat: string; lon: string }[]): { lat: number; lng: number } | null =>
  results.length > 0 ? { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) } : null;
