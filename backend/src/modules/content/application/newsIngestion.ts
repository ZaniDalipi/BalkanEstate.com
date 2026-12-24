/**
 * News ingestion: pull Balkan real-estate news from RSS and store it with a
 * cover link; clean up old items. Run by cron (`cron/index.ts`) and by the
 * admin "fetch" / "cleanup" buttons. Moved from `services/newsService.ts`.
 */
import { cronLogger as logger } from '../../../infrastructure/logging/logger';
import { categorizeNews, cleanupCutoff, feedItemCountry, newsExcerpt } from '../domain/newsRules';
import { pickNewsCover, type GalleryCity } from '../domain/newsCover';
import { newsRepository } from '../infrastructure/newsRepository';
import { mediaGateway } from '../infrastructure/mediaGateway';
import {
  DEDICATED_RSS_FEEDS, NEWS_SOURCES, fetchFeedItems, fetchGoogleNewsItems, fetchOgImage, type FeedItem,
} from '../infrastructure/newsFeeds';

type CountryItem = FeedItem & { country: string; countryCode: string };

/** City Gallery photos for covers; a failure only means covers fall back. */
async function loadGallery(): Promise<GalleryCity[]> {
  try {
    return await newsRepository.galleryCities();
  } catch (err) {
    logger.warn(`Could not load City Gallery for news covers: ${err}`);
    return [];
  }
}

/**
 * Store one item unless its link is already stored. The cover is chosen once,
 * here, and kept as a link; the article page is only fetched when the City
 * Gallery has nothing better (see `domain/newsCover.ts`).
 */
async function saveItem(item: CountryItem, gallery: GalleryCity[]): Promise<boolean> {
  if (await newsRepository.existsWithSourceUrl(item.link)) return false;

  const excerpt = newsExcerpt(item.title, item.description);
  const coverInput = { title: item.title, excerpt, country: item.country, articleUrl: item.link };
  let cover = pickNewsCover(coverInput, gallery);
  if (!cover || cover.source === 'country-gallery') {
    const ogImage = await fetchOgImage(item.link);
    cover = pickNewsCover({ ...coverInput, ogImage }, gallery) ?? cover;
  }

  await newsRepository.create({
    title: item.title,
    excerpt,
    country: item.country,
    countryCode: item.countryCode,
    source: item.source || new URL(item.link).hostname.replace('www.', ''),
    sourceUrl: item.link,
    category: categorizeNews(item.title, excerpt),
    publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
    fetchedAt: new Date(),
    ...(cover ? { coverImageUrl: cover.url } : {}),
  });
  return true;
}

/** Fetch every source and store new items. Returns how many were added. */
export async function fetchAndStoreNews(): Promise<number> {
  logger.info('📰 Starting news fetch cycle...');
  let added = 0;
  const gallery = await loadGallery();

  // 1. Google News RSS, per country query
  for (const src of NEWS_SOURCES) {
    for (const query of src.queries) {
      try {
        for (const item of await fetchGoogleNewsItems(query)) {
          try {
            if (await saveItem({ ...item, country: src.country, countryCode: src.countryCode }, gallery)) added++;
          } catch (err) {
            logger.error(`Failed saving article "${item.title}": ${err}`);
          }
        }
      } catch (err) {
        logger.error(`Failed processing query "${query}" for ${src.country}: ${err}`);
      }
    }
  }

  // 2. Dedicated feeds (real-estate publications, Balkan news outlets)
  logger.info('📰 Fetching from dedicated RSS feeds...');
  for (const feed of DEDICATED_RSS_FEEDS) {
    try {
      for (const item of await fetchFeedItems(feed)) {
        const country = feedItemCountry(item, feed.countries, NEWS_SOURCES);
        if (!country) continue;
        try {
          if (await saveItem({ ...item, source: feed.source, ...country }, gallery)) added++;
        } catch (err) {
          logger.error(`Failed saving article from ${feed.source}: ${err}`);
        }
      }
    } catch (err) {
      logger.error(`Failed processing feed ${feed.source}: ${err}`);
    }
  }

  logger.info(`📰 News fetch complete. ${added} new articles added.`);
  return added;
}

/** Delete items older than `monthsOld` months and their stored covers. */
export async function cleanupOldNews(monthsOld = 3): Promise<number> {
  const cutoff = cleanupCutoff(monthsOld, new Date());
  const old = await newsRepository.findPublishedBefore(cutoff);
  if (old.length === 0) return 0;

  const publicIds = old.map(a => a.coverImagePublicId).filter(Boolean) as string[];
  if (publicIds.length > 0) await mediaGateway.deleteImages(publicIds);

  const deleted = await newsRepository.deletePublishedBefore(cutoff);
  logger.info(`🗑️ Cleaned up ${deleted} news articles older than ${monthsOld} months.`);
  return deleted;
}
