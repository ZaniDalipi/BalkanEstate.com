import * as cheerio from 'cheerio';
import type { IListingSource } from '../models/ListingSource';
import { isValidListingItem } from '../../application/listingNormalizerService';
import { looksLikeListingPath } from '../../application/listingDetectorService';
import { listingJsonLdNodes } from '../../domain/attributes/jsonLdNodes';
import { isBotChallengePage } from './htmlScrape/indexPages';
import { nextHrefFromSelector } from './htmlScrape/crawlIndexPages';
import { httpGet } from './httpClient';
import { discoverSitemapUrls } from './sitemap';
import { usableAdapterConfig } from './adapterConfig';
import type { FetchOptions, PageCache, RawListing, SourceAdapter } from './types';
import { cachedPage } from './cachedPage';
import { pagesToRead } from './pagesToRead';
import { isJobCancelled, throwIfCancelled } from '../../../../infrastructure/jobs/jobCancellation';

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

export class JsonLdAdapter implements SourceAdapter {
  readonly type = 'jsonLd' as const;

  private async parsePage(
    url: string,
    accepted: Set<string>,
    requestOpts: { userAgent?: string; requestDelayMs?: number; respectRobotsTxt?: boolean; signal?: AbortSignal },
    pageCache?: PageCache
  ): Promise<{ jsonLd: Record<string, unknown> | null; detailHtml: string } | null> {
    const fetchHtml = async (u: string) => String((await httpGet<string>(u, { ...requestOpts, responseType: 'text' })).data);
    const html = await cachedPage(url, fetchHtml, pageCache);
    if (isBotChallengePage(html)) return null;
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
    return { jsonLd, detailHtml: html };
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
      const maxPages = cfg.maxPages ?? Number.POSITIVE_INFINITY;
      const visitedPages = new Set<string>();
      for (let i = 0; i < maxPages && current && !visitedPages.has(current); i++) {
        const pageUrl: string = current;
        visitedPages.add(pageUrl);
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
    // limit that is about `limit` pages, not every URL in the sitemap.
    let fetched = 0;
    const total = () => pagesToRead(urls.length, limit, fetched, out.length);
    options.onProgress?.(total(), 0);

    for (const url of urls) {
      throwIfCancelled(options.signal);
      let counted = false;
      try {
        const result = await this.parsePage(url, accepted, requestOpts, options.pageCache);
        fetched++;
        counted = true;
        if (!result) {
          options.onProgress?.(total(), fetched);
          continue;
        }
        const { jsonLd, detailHtml } = result;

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
          options.onProgress?.(total(), fetched);
          continue;
        }

        const id = String(
          (jsonLd && (jsonLd['@id'] ?? jsonLd['identifier'] ?? jsonLd['sku'])) ?? url
        );
        out.push({ id, url, raw });
        options.onProgress?.(total(), fetched);
        if (limit && out.length >= limit) break;
      } catch (err) {
        if (isJobCancelled(err)) throw err;
        // skip failed page; orchestrator records per-listing failures
        if (!counted) fetched++; // a page that failed to load still counts as read
        options.onProgress?.(total(), fetched);
      }
    }

    return out;
  }
}
