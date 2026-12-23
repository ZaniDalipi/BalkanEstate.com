/**
 * Cover pictures for news without one: a small Wikipedia thumbnail of a
 * landmark of the story's country. Wikipedia is an outside service, not our
 * API, so these are plain fetches with no credentials.
 */
import { COUNTRY_IMAGE_TOPICS, type NewsItem } from '../domain/news';

// In-memory cache so we only fetch once per session
const thumbnailCache: Record<string, string | null> = {};

/** Fetch a small thumbnail URL for a country via Wikipedia REST API (JSON only, ~1KB) */
async function fetchCountryThumbnail(country: string): Promise<string | null> {
  if (country in thumbnailCache) return thumbnailCache[country];
  const topic = COUNTRY_IMAGE_TOPICS[country] || country;
  try {
    // eslint-disable-next-line no-restricted-syntax -- third-party (Wikipedia), not our API
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`);
    if (!res.ok) { thumbnailCache[country] = null; return null; }
    const data = await res.json();
    // Prefer thumbnail (~320px) over original (can be 5000px+)
    const url = data.thumbnail?.source || null;
    thumbnailCache[country] = url;
    return url;
  } catch {
    thumbnailCache[country] = null;
    return null;
  }
}

/** Enrich news items with small Wikipedia thumbnails (cached, ~1KB JSON per country) */
export async function withCountryCovers(items: NewsItem[]): Promise<NewsItem[]> {
  const countriesNeeded = [...new Set(
    items.filter(i => !i.coverImageUrl).map(i => i.country)
  )];
  // All fetches run in parallel + are cached — typically completes in <200ms
  const imageMap: Record<string, string | null> = {};
  await Promise.all(
    countriesNeeded.map(async (country) => {
      imageMap[country] = await fetchCountryThumbnail(country);
    })
  );
  return items.map(item => ({
    ...item,
    coverImageUrl: item.coverImageUrl || imageMap[item.country] || undefined,
  }));
}

