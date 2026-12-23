/**
 * A city's lead image from Wikipedia's page summary — the last resort of the
 * city card's photo chain. Wikipedia is an outside service, not our API, so
 * this is a plain fetch with no credentials.
 */

/** The titles tried in order: the bare name, "City, Country", "City (city)". */
export function wikipediaTitles(city: string, country: string): string[] {
  return [city, `${city}, ${country}`, `${city} (city)`];
}

/** The first image any candidate page has, or null when none has one. */
export async function findWikipediaCityImage(city: string, country: string): Promise<string | null> {
  for (const term of wikipediaTitles(city, country)) {
    try {
      // eslint-disable-next-line no-restricted-syntax -- third-party (Wikipedia), not our API
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(term)}`,
        { headers: { Accept: 'application/json' } },
      );
      if (!res.ok) continue;
      const data = await res.json();
      const src: string | undefined = data.originalimage?.source || data.thumbnail?.source;
      if (src) return src;
    } catch {
      // Try the next candidate title.
    }
  }
  return null;
}
