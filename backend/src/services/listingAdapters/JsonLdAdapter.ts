import * as cheerio from 'cheerio';
import type { IListingSource } from '../../models/ListingSource';
import { isValidListingItem } from '../listingNormalizerService';
import { looksLikeListingPath } from '../listingDetectorService';
import { listingJsonLdNodes } from '../listingAttributes/jsonLdNodes';
import { isBotChallengePage } from './htmlScrape/indexPages';
import { nextHrefFromSelector } from './htmlScrape/crawlIndexPages';
import { httpGet } from './httpClient';
import { discoverSitemapUrls } from './sitemap';
import { usableAdapterConfig } from './adapterConfig';
import type { FetchOptions, PageCache, RawListing, SourceAdapter } from './types';
import { cachedPage } from './cachedPage';
import { fetchProgress } from './fetchProgress';
import { addSkip, loadFailureReason, MAX_BLOCKED_IN_A_ROW, SiteBlocksBotsError, type PageSkips } from './pageSkips';
import { isJobCancelled, throwIfCancelled } from '../jobCancellation';

interface JsonLdAdapterConfig {
  /** Listing-page URLs to crawl, OR an `indexUrl` + `linkSelector` to discover them. */
  listingUrls?: string[];
  /**
   * A page of the site whose sitemap lists the listings. Re-read on every
   * run, so listings added since the feed was set up are picked up too.
   */
  sitemapOf?: string;
  indexUrl?: string;
  /** CSS selector for anchor tags pointing at listing detail pages. */
  linkSelector?: string;
  /** Optional CSS selector for an "next page" anchor on the index. */
  nextPageSelector?: string;
  /** schema.org @types we accept; defaults to RealEstateListing/Residence/Apartment/SingleFamilyResidence/Product. */
  acceptedTypes?: string[];
  userAgent?: string;
  requestDelayMs?: number;
  respectRobotsTxt?: boolean;
  maxPages?: number;
  limit?: number;
}

const DEFAULT_TYPES = new Set([
  'RealEstateListing',
  'Residence',
  'Apartment',
  'House',
  'SingleFamilyResidence',
  'Accommodation',
  'Place',
  'Product',
]);

const matchesType = (node: Record<string, unknown>, accepted: Set<string>): boolean => {
  const t = node['@type'];
  if (!t) return false;
  if (typeof t === 'string') return accepted.has(t);
  if (Array.isArray(t)) return t.some((x) => typeof x === 'string' && accepted.has(x));
  return false;
};

const resolveUrl = (base: string, href: string): string => {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
};

/** A listing page read: the site's bot check, or the page and its listing JSON-LD (if any). */
type ParsedPage =
  | { blocked: true }
  | { blocked: false; jsonLd: Record<string, unknown> | null; detailHtml: string; hasJsonLd: boolean };

export class JsonLdAdapter implements SourceAdapter {
  readonly type = 'jsonLd' as const;

  private async parsePage(
    url: string,
    accepted: Set<string>,
    requestOpts: { userAgent?: string; requestDelayMs?: number; respectRobotsTxt?: boolean; signal?: AbortSignal },
    pageCache?: PageCache
  ): Promise<ParsedPage> {
    const fetchHtml = async (u: string) => String((await httpGet<string>(u, { ...requestOpts, responseType: 'text' })).data);
    const html = await cachedPage(url, fetchHtml, pageCache);
    if (isBotChallengePage(html)) return { blocked: true };
    const $ = cheerio.load(html);
    const blocks: unknown[] = [];
    $('script[type="application/ld+json"]').each((_, el) => {
      const txt = $(el).contents().text();
      if (!txt) return;
      try {
        blocks.push(JSON.parse(txt));
      } catch {
        // ignore malformed JSON-LD
      }
    });
    // The listing's own node — not the agency's or the website's on the same page.
    const jsonLd = listingJsonLdNodes(blocks).find((n) => matchesType(n, accepted)) ?? null;
    return { blocked: false, jsonLd, detailHtml: html, hasJsonLd: blocks.length > 0 };
  }

  async fetchListings(source: IListingSource, options: FetchOptions = {}): Promise<RawListing[]> {
    const cfg = usableAdapterConfig('jsonLd', source.adapterConfig ?? {}) as unknown as JsonLdAdapterConfig;
    const accepted = new Set(cfg.acceptedTypes ?? Array.from(DEFAULT_TYPES));
    const limit = options.limit ?? cfg.limit;
    const out: RawListing[] = [];

    const requestOpts = {
      userAgent: cfg.userAgent,
      requestDelayMs: cfg.requestDelayMs,
      respectRobotsTxt: cfg.respectRobotsTxt,
      signal: options.signal,
    };

    let urls: string[] = [];
    if (cfg.sitemapOf) {
      const fromSitemap = await discoverSitemapUrls(cfg.sitemapOf);
      urls = fromSitemap?.urls ?? cfg.listingUrls ?? [];
      if (!urls.length) throw new Error(`JsonLdAdapter: no listing URLs in the sitemap of ${cfg.sitemapOf} (source ${source.slug})`);
    } else if (cfg.listingUrls?.length) {
      urls = cfg.listingUrls;
    } else if (cfg.indexUrl && cfg.linkSelector) {
      let current: string | undefined = cfg.indexUrl;
      const maxPages = cfg.maxPages ?? 1;
      for (let i = 0; i < maxPages && current; i++) {
        const pageUrl: string = current;
        const response = await httpGet<string>(pageUrl, { ...requestOpts, responseType: 'text' });
        const $ = cheerio.load(String(response.data));
        const linkSel = cfg.linkSelector as string;
        const seen = new Set<string>();
        $(linkSel).each((_, el) => {
          const href = $(el).attr('href');
          if (!href || href.startsWith('#') || href.startsWith('javascript:') ||
              href.startsWith('mailto:') || href.startsWith('tel:')) return;
          const abs = resolveUrl(pageUrl, href);
          let pathname = '';
          try { pathname = new URL(abs).pathname; } catch { return; }
          // Only keep URLs that look like a listing detail page.
          if (!looksLikeListingPath(pathname)) return;
          if (seen.has(abs)) return;
          seen.add(abs);
          urls.push(abs);
        });
        if (cfg.nextPageSelector) {
          const nextHref = nextHrefFromSelector($, cfg.nextPageSelector);
          current = nextHref ? resolveUrl(pageUrl, nextHref) : undefined;
        } else {
          current = undefined;
        }
      }
    } else {
      throw new Error(`JsonLdAdapter: provide listingUrls OR (indexUrl + linkSelector) (source ${source.slug})`);
    }

    // Listings imported before are passed over without reading their pages.
    if (options.skip?.size) {
      const skip = options.skip;
      urls = urls.filter((u) => !skip.has(u));
    }

    // Report the pages this fetch will read before reading any, so the
    // frontend moves from "discovering" to "reading X of N" at once. With a
    // limit that is `limit` listings, not every URL in the sitemap; pages
    // that turn out not to be listings are reported as skipped, by reason.
    let fetched = 0;
    let skipped: PageSkips = {};
    let blockedInARow = 0;
    const report = () => {
      const { total, done } = fetchProgress(urls.length, limit, fetched, out.length);
      options.onProgress?.(total, done, skipped);
    };
    report();

    for (const url of urls) {
      throwIfCancelled(options.signal);
      let counted = false;
      try {
        const page = await this.parsePage(url, accepted, requestOpts, options.pageCache);
        fetched++;
        counted = true;
        if (page.blocked) {
          skipped = addSkip(skipped, 'blocked');
          report();
          // The site is turning us away: stop rather than keep asking. With
          // nothing read yet that is the fetch's answer; otherwise keep what was.
          if (++blockedInARow >= MAX_BLOCKED_IN_A_ROW) {
            if (out.length === 0) throw new SiteBlocksBotsError(url);
            break;
          }
          continue;
        }
        blockedInARow = 0;
        const { jsonLd, detailHtml } = page;

        // Build the raw payload. We always include detailHtml so the normalizer's
        // enricher can extract OpenGraph / microdata / image gallery even when
        // the page has no JSON-LD (or the JSON-LD doesn't pass our type filter).
        const raw: Record<string, unknown> = jsonLd ? { ...jsonLd, detailHtml } : { detailHtml };

        // Skip pages that have neither valid JSON-LD nor enough OpenGraph for us
        // to consider them listings.
        const hasJsonLd = jsonLd && isValidListingItem(jsonLd);
        const ogTitleHit = /<meta[^>]+property=["']og:title["']/i.test(detailHtml);
        const ogPriceHit = /<meta[^>]+property=["'](og:price:amount|product:price:amount)["']/i.test(detailHtml);
        const looksLikeListing = hasJsonLd || (ogTitleHit && (ogPriceHit || /price|cijena|cena|preis/i.test(detailHtml)));
        if (!looksLikeListing) {
          skipped = addSkip(skipped, page.hasJsonLd ? 'otherType' : 'noListingData');
          report();
          continue;
        }

        const id = String(
          (jsonLd && (jsonLd['@id'] ?? jsonLd['identifier'] ?? jsonLd['sku'])) ?? url
        );
        out.push({ id, url, raw });
        report();
        if (limit && out.length >= limit) break;
      } catch (err) {
        // A cancelled fetch, or a site that blocks us: stop, don't count it as one bad page.
        if (isJobCancelled(err) || err instanceof SiteBlocksBotsError) throw err;
        // skip failed page; orchestrator records per-listing failures
        if (!counted) fetched++; // a page that failed to load still counts as read
        skipped = addSkip(skipped, counted ? 'noListingData' : loadFailureReason(err));
        report();
      }
    }

    return out;
  }
}
