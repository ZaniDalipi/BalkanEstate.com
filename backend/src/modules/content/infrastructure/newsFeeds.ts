/**
 * Network side of the news pipeline: which feeds exist, fetching them and
 * parsing RSS. Moved from the former `services/newsService.ts` with the same
 * URLs, timeouts, headers and log lines. Business rules (relevance, country,
 * category, cover) live in `../domain`.
 */
import axios from 'axios';
import { cronLogger as logger } from '../../../infrastructure/logging/logger';
import type { NewsSource } from '../domain/newsRules';

/** Google News RSS queries per country. */
export const NEWS_SOURCES: (NewsSource & { queries: string[] })[] = [
  { country: 'Albania', countryCode: 'AL', queries: ['Albania real estate', 'Albania property investment', 'Albania housing market', 'Tirana apartment prices'] },
  { country: 'Serbia', countryCode: 'RS', queries: ['Serbia real estate', 'Serbia property market', 'Belgrade real estate investment', 'Serbia housing prices'] },
  { country: 'Croatia', countryCode: 'HR', queries: ['Croatia real estate', 'Croatia property market', 'Croatia housing investment', 'Zagreb Dubrovnik property'] },
  { country: 'Greece', countryCode: 'GR', queries: ['Greece real estate investment', 'Greece property market', 'Athens property prices', 'Greece golden visa property'] },
  { country: 'Montenegro', countryCode: 'ME', queries: ['Montenegro real estate', 'Montenegro property', 'Montenegro coastal property investment', 'Tivat Budva real estate'] },
  { country: 'North Macedonia', countryCode: 'MK', queries: ['North Macedonia real estate', 'Macedonia property', 'Skopje housing market'] },
  { country: 'Bulgaria', countryCode: 'BG', queries: ['Bulgaria real estate', 'Bulgaria property market', 'Sofia property investment', 'Bulgaria Black Sea property'] },
  { country: 'Kosovo', countryCode: 'XK', queries: ['Kosovo real estate', 'Kosovo property', 'Pristina housing market', 'Kosovo diaspora property'] },
  { country: 'Slovenia', countryCode: 'SI', queries: ['Slovenia real estate', 'Slovenia property market', 'Ljubljana property prices', 'Slovenia housing investment'] },
  { country: 'Bosnia and Herzegovina', countryCode: 'BA', queries: ['Bosnia Herzegovina real estate', 'Bosnia property', 'Sarajevo housing market', 'Bosnia property investment'] },
  { country: 'Romania', countryCode: 'RO', queries: ['Romania real estate', 'Romania property market', 'Bucharest apartment prices', 'Romania housing investment'] },
];

export interface DedicatedFeed {
  url: string;
  source: string;
  /** Countries the feed covers; empty = regional (country found from the text). */
  countries: string[];
}

/** Real-estate and Balkan news publications. */
export const DEDICATED_RSS_FEEDS: DedicatedFeed[] = [
  // Regional Balkan news outlets
  { url: 'https://balkaninsight.com/feed/', source: 'Balkan Insight', countries: [] },
  { url: 'https://seenews.com/rss', source: 'SeeNews', countries: [] },
  { url: 'https://emerging-europe.com/feed/', source: 'Emerging Europe', countries: [] },
  // Global real estate & investment
  { url: 'https://www.globalpropertyguide.com/feed', source: 'Global Property Guide', countries: [] },
  { url: 'https://www.thinkspain.com/rss/news', source: 'Think Property', countries: [] },
  // Country-specific outlets
  { url: 'https://www.croatiaweek.com/feed/', source: 'Croatia Week', countries: ['Croatia'] },
  { url: 'https://www.romania-insider.com/feed', source: 'Romania Insider', countries: ['Romania'] },
  { url: 'https://sloveniatimes.com/feed/', source: 'Slovenia Times', countries: ['Slovenia'] },
  { url: 'https://greekreporter.com/feed/', source: 'Greek Reporter', countries: ['Greece'] },
  { url: 'https://www.novinite.com/rss.php', source: 'Novinite', countries: ['Bulgaria'] },
  { url: 'https://www.b92.net/eng/rss/news.xml', source: 'B92', countries: ['Serbia'] },
  { url: 'https://www.monitor.al/feed/', source: 'Monitor Albania', countries: ['Albania'] },
  { url: 'https://balkangreenenergynews.com/feed/', source: 'Balkan Green Energy News', countries: [] },
];

export interface FeedItem { title: string; link: string; pubDate: string; source: string; description: string }

/** Parse up to 8 RSS `<item>`s; items without a title or link are dropped. */
export function parseRssItems(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
  for (const itemXml of itemMatches.slice(0, 8)) {
    const title = itemXml.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1]
      || itemXml.match(/<title>(.*?)<\/title>/)?.[1]
      || '';
    const link = itemXml.match(/<link>(.*?)<\/link>/)?.[1] || '';
    const pubDate = itemXml.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] || '';
    const source = itemXml.match(/<source[^>]*>(.*?)<\/source>/)?.[1] || '';
    const description = itemXml.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/)?.[1]
      || itemXml.match(/<description>(.*?)<\/description>/)?.[1]
      || '';
    const cleanDesc = description.replace(/<[^>]+>/g, '').trim();
    if (title && link) items.push({ title: title.trim(), link: link.trim(), pubDate, source, description: cleanDesc });
  }
  return items;
}

/** Items for one Google News query; a failure is logged and yields none. */
export async function fetchGoogleNewsItems(query: string): Promise<FeedItem[]> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en&gl=US&ceid=US:en`;
    const { data } = await axios.get(url, {
      timeout: 10000,
      headers: { 'User-Agent': 'BalkanEstateBot/1.0' },
      responseType: 'text',
    });
    return parseRssItems(data);
  } catch (err) {
    logger.error(`Failed to fetch Google News RSS for "${query}": ${err}`);
    return [];
  }
}

/** Items of one dedicated feed; a failure is logged and yields none. */
export async function fetchFeedItems(feed: DedicatedFeed): Promise<FeedItem[]> {
  try {
    const { data: xml } = await axios.get(feed.url, {
      timeout: 12000,
      headers: { 'User-Agent': 'BalkanEstateBot/1.0 (+https://balkanestateai.com)' },
      responseType: 'text',
    });
    return parseRssItems(xml);
  } catch (err) {
    logger.error(`Failed to fetch dedicated feed ${feed.source} (${feed.url}): ${err}`);
    return [];
  }
}

/** The page's og:image (else twitter:image), read from its first 50 KB; null on any failure. */
export async function fetchOgImage(url: string): Promise<string | null> {
  try {
    const { data: html } = await axios.get(url, {
      timeout: 8000,
      maxRedirects: 3,
      headers: { 'User-Agent': 'BalkanEstateBot/1.0 (+https://balkanestateai.com)' },
      responseType: 'text',
      maxContentLength: 50 * 1024,
    });
    const ogMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    if (ogMatch?.[1]) return ogMatch[1];
    const twitterMatch = html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i);
    return twitterMatch?.[1] || null;
  } catch {
    return null;
  }
}
