import { isBotChallengePage } from './htmlScrape/indexPages';
import type { PageCache } from './types';

/**
 * A listing page: from the cache when an earlier, unfinished fetch already
 * read it, otherwise fetched and kept. Bot-check and empty pages aren't kept,
 * so they are tried again next time.
 */
export const cachedPage = async (
  url: string,
  fetchHtml: (url: string) => Promise<string>,
  cache?: PageCache
): Promise<string> => {
  const hit = cache ? await cache.get(url) : undefined;
  if (hit) return hit;
  const html = await fetchHtml(url);
  if (cache && html.length > 0 && !isBotChallengePage(html)) await cache.put(url, html);
  return html;
};
