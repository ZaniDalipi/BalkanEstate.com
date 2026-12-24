import * as cheerio from 'cheerio';
import { findNextPageUrl, resolveUrl } from '../pagination/nextPageLink';
import { walkPages } from '../pagination/walkPages';
import type { RawListing } from '../types';
import type { SelectorMap } from './selectors';
import { parseIndexPage } from './indexPage';
import { isBotChallengePage } from './indexPages';

/** The site answered with a bot-check page instead of its listings. */
export class BotChallengeError extends Error {
  constructor(readonly url: string) {
    super(`${new URL(url).hostname} shows a bot check ("one moment, please") instead of its listings page`);
    this.name = 'BotChallengeError';
  }
}

export interface CrawlConfig {
  indexUrl: string;
  selectors: SelectorMap;
  followDetails: boolean;
  /** CSS selector of the "next page" anchor (configured or detected). */
  nextPageSelector?: string;
  /** Query param carrying the page number, e.g. `page` in `?page=2`. */
  pageParam?: string;
  pageStart?: number;
  maxPages: number;
  limit?: number;
  /** Keep only the stubs this accepts (e.g. not imported yet); see walkPages. */
  include?: (stub: RawListing) => boolean;
  /** Aborted when the fetch is cancelled. */
  signal?: AbortSignal;
  /** Wall-clock deadline (epoch ms) after which no further pages are fetched. */
  deadline?: number;
}

export interface CrawlDeps {
  fetchHtml: (url: string) => Promise<string>;
  onPage?: (listingsSoFar: number) => void;
}

/**
 * The configured "next" selector's href — only when it points at one page.
 * A selector matching every pager link (e.g. `a.page-link`) would send page 2
 * back to page 1 through "‹ previous", ending the crawl; those fall back to
 * reading the page's own next link.
 */
export const nextHrefFromSelector = ($: cheerio.CheerioAPI, selector: string): string | undefined => {
  const hrefs = new Set(
    $(selector)
      .toArray()
      .map((el) => $(el).attr('href')?.trim())
      .filter((h): h is string => Boolean(h))
  );
  return hrefs.size === 1 ? [...hrefs][0] : undefined;
};

/**
 * Walk every page of a listings index and return all listing stubs, in page
 * order, de-duplicated by detail URL. Each page's next link comes from the
 * configured selector or is detected from the page; sites without one
 * ("Load more", infinite scroll) get their page-URL pattern guessed.
 */
export const crawlIndexPages = (cfg: CrawlConfig, deps: CrawlDeps): Promise<RawListing[]> =>
  walkPages<RawListing>({
    firstUrl: cfg.indexUrl,
    pattern: cfg.pageParam ? { kind: 'query', param: cfg.pageParam, base: 1 } : undefined,
    firstPageNo: cfg.pageStart,
    maxPages: cfg.maxPages,
    limit: cfg.limit,
    deadline: cfg.deadline,
    keyOf: (stub) => stub.url ?? stub.id,
    include: cfg.include,
    signal: cfg.signal,
    onPage: deps.onPage,
    load: async (url, pageNo) => {
      const html = await deps.fetchHtml(url);
      if (isBotChallengePage(html)) throw new BotChallengeError(url);
      const $ = cheerio.load(html);
      const items = parseIndexPage($, url, cfg.selectors, cfg.followDetails);
      const viaSelector = cfg.nextPageSelector ? nextHrefFromSelector($, cfg.nextPageSelector) : undefined;
      const nextUrl = viaSelector ? resolveUrl(url, viaSelector) : findNextPageUrl($, url, pageNo);
      return { items, nextUrl };
    },
  });
