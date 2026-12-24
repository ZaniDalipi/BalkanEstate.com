import axios from 'axios';
import * as cheerio from 'cheerio';
import { isValidListingItem } from '../domain/feedFields/validItem';
import { findSiteProfile } from '../domain/listingDetectorProfiles';
import { fetchWithBrowser } from '../infrastructure/adapters/browserClient';
import { extractEmbeddedSpaListings } from '../infrastructure/adapters/embeddedState';
import { detectXmlFeed } from '../infrastructure/adapters/xmlFeed/detectXmlFeed';
import { discoverSitemapUrls } from '../infrastructure/adapters/sitemap';
import { planCatalogue } from '../infrastructure/adapters/htmlScrape/detectCatalogue';
import { buildJsonFieldMap } from '../domain/attributes/buildJsonFieldMap';
import { BROWSER_UA, type DetectResult, TIMEOUT, buildBrowserHeaders } from './detection/feedFetch';
import { detectHtmlScrape, detectPagination, findJsonLdInHtml } from './detection/htmlDetection';
import { jsonLdFieldMap, probeJsonFeed, probeWordPress, wpFieldMap } from './detection/jsonDetection';

/**
 * Strict variant for the initial homepage fetch — surfaces the HTTP status so
 * detectFeedForUrl can give the user a meaningful error if the site blocks us
 * with 403 / Cloudflare instead of just saying "could not auto-detect".
 */
const fetchPageStrict = async (
  url: string
): Promise<{ html: string; status: number; finalUrl: string } | { html: null; status: number; reason: string }> => {
  try {
    const r = await axios.get<string>(url, {
      timeout: TIMEOUT,
      headers: buildBrowserHeaders(url),
      responseType: 'text',
      decompress: true,
      maxRedirects: 5,
      validateStatus: () => true,
    });
    if (r.status >= 200 && r.status < 400) {
      const finalUrl = (r.request as { res?: { responseUrl?: string } } | undefined)?.res?.responseUrl ?? url;
      return { html: typeof r.data === 'string' ? r.data : '', status: r.status, finalUrl };
    }
    let reason = `HTTP ${r.status}`;
    if (r.status === 403) reason = 'HTTP 403 — the site is blocking automated access (likely Cloudflare or anti-bot).';
    else if (r.status === 404) reason = 'HTTP 404 — page not found. Double-check the URL.';
    else if (r.status === 429) reason = 'HTTP 429 — rate-limited.';
    else if (r.status >= 500) reason = `HTTP ${r.status} — the site is temporarily unavailable.`;
    return { html: null, status: r.status, reason };
  } catch (err) {
    if (axios.isAxiosError(err)) {
      if (err.code === 'ENOTFOUND') return { html: null, status: 0, reason: 'Domain could not be resolved — check the spelling.' };
      if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        return { html: null, status: 0, reason: `Connection timed out after ${TIMEOUT}ms.` };
      }
    }
    return { html: null, status: 0, reason: (err as Error).message };
  }
};

/**
 * Probe a URL with optional auth headers and build an adapter config from the
 * response. Used when the user already knows the API endpoint and credentials.
 */
export const detectFeedForUrlWithAuth = async (
  rawUrl: string,
  headers: Record<string, string>
): Promise<DetectResult> => {
  const url = rawUrl.trim();
  let data: unknown;
  try {
    const r = await axios.get(url, {
      timeout: TIMEOUT,
      headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json, */*', ...headers },
      responseType: 'json',
      validateStatus: (s) => s < 500,
    });
    if (r.status >= 400) {
      throw new Error(`API returned HTTP ${r.status} — check the URL and auth credentials`);
    }
    data = r.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      throw new Error(`API returned HTTP ${err.response.status} — check the URL and auth credentials`);
    }
    throw err;
  }

  let items: Record<string, unknown>[] = [];
  let itemsPath = '$[*]';

  if (Array.isArray(data) && data.length > 0) {
    items = data as Record<string, unknown>[];
  } else if (data && typeof data === 'object') {
    for (const key of ['data', 'items', 'results', 'listings', 'properties', 'nekretnine']) {
      const val = (data as Record<string, unknown>)[key];
      if (Array.isArray(val) && val.length > 0) {
        items = val as Record<string, unknown>[];
        itemsPath = `$.${key}[*]`;
        break;
      }
    }
  }

  if (items.length === 0) {
    throw new Error(
      'API responded but returned no items. Check the URL, auth credentials, and that the endpoint returns a list of listings.'
    );
  }

  // Filter to only items that look like real listings
  const validItems = items.filter(item => isValidListingItem(item));
  if (validItems.length === 0) {
    throw new Error(
      'API returned items but none look like real estate listings. ' +
      'Listings must have at least (title or description) and (price or location/city/country).'
    );
  }

  const sample = validItems[0];
  const authConfig: Record<string, unknown> = {};
  if (Object.keys(headers).length > 0) authConfig.headers = headers;

  return {
    adapterType: 'customApi',
    adapterConfig: {
      endpoint: url,
      ...authConfig,
      itemsPath,
      idPath: '$.id',
      urlPath: '$.url',
    },
    fieldMap: buildJsonFieldMap(sample),
    sample,
    hint: `Custom API detected — ${validItems.length} valid item(s) detected out of ${items.length}`,
  };
};

/**
 * htmlScrape config for a site's catalogue pages (for sale, for rent…),
 * with the card selectors read from the first one. Every page of every
 * catalogue is crawled, and each listing's detail page is read.
 */
const catalogueScrapeResult = (html: string, indexUrls: string[], total?: number): DetectResult | null => {
  const [indexUrl, ...more] = indexUrls;
  const scrape = detectHtmlScrape(html, indexUrl);
  if (!scrape) return null;
  const pagination = detectPagination(html, indexUrl);
  const names = indexUrls.map((u) => new URL(u).pathname).join(', ');
  return {
    adapterType: 'htmlScrape',
    adapterConfig: {
      indexUrl,
      ...(more.length && { indexUrls: more }),
      selectors: scrape.selectors,
      ...(pagination?.type === 'nextSelector' ? { nextPageSelector: pagination.selector } : {}),
      ...(pagination?.type === 'pageParam' ? { pageParam: pagination.param } : {}),
      followDetails: true,
      requestDelayMs: 2000,
      respectRobotsTxt: true,
      maxPages: 500,
    },
    fieldMap: { title: 'title', price: 'price', description: 'description', imageUrl: 'image', sourceUrl: 'url' },
    sample: scrape.sample,
    hint: `Listing catalogue found (${names})${total ? ` — the site says ${total} listings` : ''}; every page and every listing's details will be fetched`,
  };
};

/**
 * The site answers with a bot check instead of its listings. We don't try to
 * get past it; the sitemap it publishes for crawlers lists the listings, and
 * each listing page is read on every sync.
 */
const detectFromSitemapBehindBotCheck = async (pageUrl: string): Promise<DetectResult> => {
  const sitemap = await discoverSitemapUrls(pageUrl);
  if (!sitemap || sitemap.urls.length < 3) {
    throw new Error(
      `${new URL(pageUrl).hostname} shows a bot check instead of its listings, and publishes no sitemap of them. ` +
      'Ask the agency for an XML or JSON export of its listings and paste that link instead.'
    );
  }
  return {
    adapterType: 'jsonLd',
    adapterConfig: { sitemapOf: pageUrl, requestDelayMs: 2000, respectRobotsTxt: true },
    fieldMap: jsonLdFieldMap(),
    hint: `The listing pages are behind a bot check, so the site's sitemap is used — ${sitemap.urls.length} listing(s) found; each is read in full on every sync`,
  };
};

export const detectFeedForUrl = async (rawUrl: string): Promise<DetectResult> => {
  const url = rawUrl.trim();

  // ── 1. Fetch the page HTML ────────────────────────────────────────────────────
  const fetched = await fetchPageStrict(url);
  const html = fetched.html;
  const fetchFailureReason = html === null ? (fetched as { reason: string }).reason : null;
  /** "the site says N in total" — shown in the hint for a listings page. */
  let totalNote = '';

  if (html && typeof html === 'string') {
    // 1-. The URL is an XML feed: RSS/Atom, or an agency XML export.
    const xml = await detectXmlFeed(html);
    if (xml?.kind === 'rss') {
      return {
        adapterType: 'rss',
        adapterConfig: { feedUrl: url },
        fieldMap: { title: 'title', description: 'contentSnippet', sourceUrl: 'link', imageUrl: 'enclosure.url' },
        hint: 'RSS / Atom feed detected',
      };
    }
    if (xml?.kind === 'listings' && xml.items.length > 0) {
      return {
        adapterType: 'xmlFeed',
        adapterConfig: { endpoint: url, itemsPath: xml.itemsPath, idPath: xml.idPath, ...(xml.urlPath && { urlPath: xml.urlPath }) },
        fieldMap: buildJsonFieldMap(xml.items[0]),
        sample: xml.items[0],
        hint: `XML listings feed detected — ${xml.items.length} listing(s); every attribute is mapped`,
      };
    }

    // 1-b. Where the whole catalogue is: a homepage only shows featured cards,
    //      and a catalogue behind a bot check is read from the sitemap instead.
    const landedOn = 'finalUrl' in fetched && fetched.finalUrl ? fetched.finalUrl : url;
    const plan = await planCatalogue(html, landedOn, {
      fetchPage: async (u) => (await fetchPageStrict(u)).html,
      countCards: (h, u) => detectHtmlScrape(h, u)?.count ?? 0,
    });
    if (plan.kind === 'sitemap') return detectFromSitemapBehindBotCheck(landedOn);
    if (plan.kind === 'indexPages') {
      const catalogue = catalogueScrapeResult(plan.html, plan.indexUrls, plan.total);
      if (catalogue) return catalogue;
    }
    totalNote = plan.kind === 'asPasted' && plan.total ? ` — the site says ${plan.total} in total, all pages will be fetched` : '';

    // A page listing many properties (an agency's index) must be crawled page
    // by page, not read as one listing — even when it carries JSON-LD.
    const isIndexPage = (detectHtmlScrape(html, url)?.count ?? 0) >= 2;

    // 1a. JSON-LD embedded in a single listing page (Schema.org RealEstateListing etc.)
    if (!isIndexPage && findJsonLdInHtml(html)) {
      return {
        adapterType: 'jsonLd',
        adapterConfig: { listingUrls: [url] },
        fieldMap: jsonLdFieldMap(),
        hint: 'Schema.org JSON-LD (RealEstateListing) detected on the page',
      };
    }

    // 1b. Embedded SPA state (Next.js __NEXT_DATA__, Nuxt __NUXT__, window.__INITIAL_STATE__).
    //     Modern portals (cityexpert.rs, indomio.rs, etc.) embed the full page
    //     data as structured JSON — most reliable source of field-rich listings.
    const spaData = extractEmbeddedSpaListings(html);
    if (spaData) {
      const validItems = spaData.items.filter(i => isValidListingItem(i));
      if (validItems.length >= 2) {
        const sample = validItems[0];
        return {
          adapterType: 'jsonFeed',
          adapterConfig: {
            endpoint: url,
            embeddedState: true,
            itemsPath: spaData.itemsPath,
            idPath: '$.id',
            urlPath: '$.url',
          },
          fieldMap: buildJsonFieldMap(sample),
          sample,
          hint: `Embedded ${spaData.source} data detected — ${validItems.length} listing(s) found`,
        };
      }
    }

    // 1c. WordPress site — probe structured REST API endpoints (property CPTs first,
    //     then generic posts). This gives real JSON with all fields, no news mixing.
    if (html.includes('/wp-content/') || html.includes('wp-json')) {
      const wp = await probeWordPress(url);
      if (wp) {
        return {
          adapterType: 'customApi',
          adapterConfig: {
            endpoint: wp.endpoint,
            query: { per_page: 100, _embed: 'true' },
            pagination: { type: 'page', pageParam: 'page', maxPages: 100 },
            itemsPath: '$[*]',
            idPath: '$.id',
            urlPath: '$.link',
          },
          fieldMap: wpFieldMap(),
          sample: wp.items[0],
          hint: 'WordPress REST API detected — structured JSON listing data',
        };
      }
    }
  }

  // ── 2. URL itself as a JSON feed ─────────────────────────────────────────────
  const jsonResult = await probeJsonFeed(url);
  if (jsonResult) {
    const sample = jsonResult.items[0];
    return {
      adapterType: 'jsonFeed',
      adapterConfig: { endpoint: url, itemsPath: jsonResult.itemsPath, idPath: '$.id', urlPath: '$.url' },
      fieldMap: buildJsonFieldMap(sample),
      sample,
      hint: `JSON feed detected — ${jsonResult.items.length} item(s) in response`,
    };
  }

  // ── 3. WordPress REST on origin (when HTML fetch failed or WP wasn't detectable) ──
  const origin = (() => { try { return new URL(url).origin; } catch { return ''; } })();
  if (origin) {
    const wp = await probeWordPress(url);
    if (wp) {
      return {
        adapterType: 'customApi',
        adapterConfig: {
          endpoint: wp.endpoint,
          query: { per_page: 100, _embed: 'true' },
          pagination: { type: 'page', pageParam: 'page', maxPages: 100 },
          itemsPath: '$[*]',
          idPath: '$.id',
          urlPath: '$.link',
        },
        fieldMap: wpFieldMap(),
        sample: wp.items[0],
        hint: 'WordPress REST API detected — structured JSON listing data',
      };
    }
  }

  // ── 4. Known Balkan portal profile → then generic HTML card detection ─────────
  if (html && typeof html === 'string') {
    // 4a. Known-site profiles (nekretnine.hr, 4zida.rs, etc.)
    const profile = findSiteProfile(url);
    if (profile) {
      const $ = cheerio.load(html);
      const cardCount = $(profile.listingItem).length;
      if (cardCount >= 2) {
        const firstCard = $(profile.listingItem).first();
        const pickText = (sel?: string) => sel ? firstCard.find(sel.split('|')[0]).first().text().trim() || undefined : undefined;
        const pickAttr = (sel?: string) => {
          if (!sel) return undefined;
          const [css, attr] = sel.split('|attr:');
          if (!attr) return firstCard.find(css).first().text().trim() || undefined;
          return firstCard.find(css).first().attr(attr) || undefined;
        };
        const rawLink = pickAttr(profile.link);
        const sample: Record<string, unknown> = {
          title: pickText(profile.title),
          price: pickText(profile.price),
          location: pickText(profile.location),
          sqft: pickText(profile.sqft),
          image: pickAttr(profile.image),
          url: rawLink ? (() => { try { return new URL(rawLink, url).toString(); } catch { return rawLink; } })() : undefined,
        };
        const autoPagination = profile.nextPageSelector || profile.pageParam ? null : detectPagination(html, url);
        return {
          adapterType: 'htmlScrape',
          adapterConfig: {
            indexUrl: url,
            selectors: {
              listingItem: profile.listingItem,
              link: profile.link,
              title: profile.title,
              price: profile.price,
              image: profile.image,
              description: undefined,
              ...(profile.location && { location: profile.location }),
              ...(profile.sqft && { sqft: profile.sqft }),
            },
            ...(profile.nextPageSelector ? { nextPageSelector: profile.nextPageSelector } :
                autoPagination?.type === 'nextSelector' ? { nextPageSelector: autoPagination.selector } : {}),
            ...(profile.pageParam ? { pageParam: profile.pageParam } :
                autoPagination?.type === 'pageParam' ? { pageParam: autoPagination.param } : {}),
            followDetails: true,
            requestDelayMs: 2000,
            respectRobotsTxt: true,
            maxPages: 500,
          },
          fieldMap: {
            title: 'title',
            price: 'price',
            city: 'location',
            sqft: 'sqft',
            imageUrl: 'image',
            sourceUrl: 'url',
          },
          sample,
          hint: `Known site: ${new URL(url).hostname} — ${cardCount} listing card(s) detected`,
        };
      }
    }

    // 4b. Generic heuristic: find listing-like anchors and identify card container
    const scrape = detectHtmlScrape(html, url);
    if (scrape) {
      const pagination = detectPagination(html, url);
      return {
        adapterType: 'htmlScrape',
        adapterConfig: {
          indexUrl: url,
          selectors: scrape.selectors,
          ...(pagination?.type === 'nextSelector' ? { nextPageSelector: pagination.selector } : {}),
          ...(pagination?.type === 'pageParam' ? { pageParam: pagination.param } : {}),
          followDetails: true,
          requestDelayMs: 2000,
          respectRobotsTxt: true,
          maxPages: 500,
        },
        fieldMap: {
          title: 'title',
          price: 'price',
          description: 'description',
          imageUrl: 'image',
          sourceUrl: 'url',
        },
        sample: scrape.sample,
        hint: `HTML listing page — found ${scrape.count} listing card(s) on the first page${totalNote}${pagination ? ` (pagination: ${pagination.type === 'pageParam' ? `?${pagination.param}=N` : pagination.selector})` : ''}`,
      };
    }
  }

  // ── 5. Sitemap discovery — most reliable for JS-heavy portals ─────────────────
  //     Fetch detail pages individually and parse JSON-LD / OpenGraph from each.
  const sitemap = await discoverSitemapUrls(url);
  if (sitemap && sitemap.urls.length >= 3) {
    return {
      adapterType: 'jsonLd',
      adapterConfig: {
        listingUrls: sitemap.urls,
        requestDelayMs: 2000,
        respectRobotsTxt: true,
      },
      fieldMap: jsonLdFieldMap(),
      hint: `Sitemap discovered (${sitemap.source}) — ${sitemap.urls.length} listing URL(s) will be fetched`,
    };
  }

  // ── 6. JavaScript-rendered site — retry with headless Chromium ──────────────
  //     Many modern portals (React/Next.js/Vue) serve near-empty HTML to bots.
  //     Launch a real browser, wait for network to settle, then re-run all
  //     detection steps on the fully-rendered DOM.
  let browserHtml: string | null = null;
  try {
    const result = await fetchWithBrowser(url, { waitUntil: 'networkidle', settleMs: 1000 });
    browserHtml = result.html;
  } catch (browserErr) {
    // Browser fetch failed — swallow and fall through to the final error
  }

  if (browserHtml && browserHtml.length > 500) {
    // Re-run JSON-LD check on browser-rendered HTML
    if ((detectHtmlScrape(browserHtml, url)?.count ?? 0) < 2 && findJsonLdInHtml(browserHtml)) {
      return {
        adapterType: 'jsonLd',
        adapterConfig: { listingUrls: [url], usePlaywright: true },
        fieldMap: jsonLdFieldMap(),
        hint: 'Schema.org JSON-LD detected after JavaScript rendering (headless browser)',
      };
    }

    // Re-run SPA state check
    const spaData = extractEmbeddedSpaListings(browserHtml);
    if (spaData) {
      const validItems = spaData.items.filter(i => isValidListingItem(i));
      if (validItems.length >= 2) {
        const sample = validItems[0];
        return {
          adapterType: 'jsonFeed',
          adapterConfig: {
            endpoint: url,
            embeddedState: true,
            itemsPath: spaData.itemsPath,
            idPath: '$.id',
            urlPath: '$.url',
            usePlaywright: true,
          },
          fieldMap: buildJsonFieldMap(sample),
          sample,
          hint: `Embedded ${spaData.source} data detected after JavaScript rendering — ${validItems.length} listing(s)`,
        };
      }
    }

    // Re-run HTML card detection
    const profile = findSiteProfile(url);
    if (profile) {
      const $ = cheerio.load(browserHtml);
      const cardCount = $(profile.listingItem).length;
      if (cardCount >= 2) {
        const pagination = detectPagination(browserHtml, url);
        return {
          adapterType: 'htmlScrape',
          adapterConfig: {
            indexUrl: url,
            selectors: {
              listingItem: profile.listingItem,
              link: profile.link,
              title: profile.title,
              price: profile.price,
              image: profile.image,
              ...(profile.location && { location: profile.location }),
              ...(profile.sqft && { sqft: profile.sqft }),
            },
            ...(profile.nextPageSelector ? { nextPageSelector: profile.nextPageSelector } :
                pagination?.type === 'nextSelector' ? { nextPageSelector: pagination.selector } : {}),
            ...(profile.pageParam ? { pageParam: profile.pageParam } :
                pagination?.type === 'pageParam' ? { pageParam: pagination.param } : {}),
            followDetails: true,
            requestDelayMs: 2500,
            respectRobotsTxt: true,
            maxPages: 500,
            usePlaywright: true,
          },
          fieldMap: { title: 'title', price: 'price', city: 'location', sqft: 'sqft', imageUrl: 'image', sourceUrl: 'url' },
          hint: `Known site: ${new URL(url).hostname} — ${cardCount} listing card(s) detected after JavaScript rendering`,
        };
      }
    }

    const scrape = detectHtmlScrape(browserHtml, url);
    if (scrape) {
      const pagination = detectPagination(browserHtml, url);
      return {
        adapterType: 'htmlScrape',
        adapterConfig: {
          indexUrl: url,
          selectors: scrape.selectors,
          ...(pagination?.type === 'nextSelector' ? { nextPageSelector: pagination.selector } : {}),
          ...(pagination?.type === 'pageParam' ? { pageParam: pagination.param } : {}),
          followDetails: true,
          requestDelayMs: 2500,
          respectRobotsTxt: true,
          maxPages: 500,
          usePlaywright: true,
        },
        fieldMap: { title: 'title', price: 'price', description: 'description', imageUrl: 'image', sourceUrl: 'url' },
        sample: scrape.sample,
        hint: `JavaScript-rendered listing page — ${scrape.count} card(s) found after headless browser rendering`,
      };
    }
  }

  // ── Nothing found ─────────────────────────────────────────────────────────────
  if (fetchFailureReason && !browserHtml) {
    throw new Error(
      `Could not auto-detect listings: ${fetchFailureReason} ` +
      'Try pasting a direct JSON feed URL or a JSON sample from the agency portal.'
    );
  }
  throw new Error(
    'Could not auto-detect a supported listing format. The site may use a custom ' +
    'layout that our detector does not recognize. Try the "Paste JSON sample" option, ' +
    'or contact the site owner to ask for their API or JSON export.'
  );
};
