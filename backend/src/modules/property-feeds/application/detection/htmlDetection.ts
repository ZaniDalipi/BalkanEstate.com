import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { LOCALE_SEGMENT_RE } from './feedFetch';
import { looksLikeListingPath } from './listingPaths';

/** Check if page has JSON-LD with real-estate types. */
export const findJsonLdInHtml = (html: string): boolean => {
  const $ = cheerio.load(html);
  const ACCEPTED = new Set(['RealEstateListing', 'Residence', 'Apartment', 'House', 'Product']);
  let found = false;
  $('script[type="application/ld+json"]').each((_, el) => {
    if (found) return;
    try {
      const data = JSON.parse($(el).html() ?? '{}');
      const items = Array.isArray(data) ? data : [data];
      if (items.some((i) => i['@type'] && ACCEPTED.has(String(i['@type'])))) found = true;
    } catch {/* ignore */}
  });
  return found;
};

/**
 * Smart HTML scrape detection: parse a page (e.g. an agency listings page),
 * find anchors that match listing-detail URL patterns, identify the common
 * card container, and synthesize an htmlScrape adapter config.
 *
 * Returns null when fewer than 2 listing-link anchors are found.
 */
export const detectHtmlScrape = (
  html: string,
  pageUrl: string
): {
  selectors: {
    listingItem: string;
    link: string;
    title?: string;
    price?: string;
    image?: string;
    description?: string;
  };
  sample: Record<string, unknown>;
  count: number;
} | null => {
  const $ = cheerio.load(html);

  // 1. Collect anchors that point at listing-detail URLs.
  type AnchorInfo = { el: cheerio.Cheerio<AnyNode>; href: string; abs: string };
  const anchors: AnchorInfo[] = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    if (!href) return;
    let abs: string;
    try { abs = new URL(href, pageUrl).toString(); } catch { return; }
    let pathname: string;
    try { pathname = new URL(abs).pathname; } catch { return; }
    if (looksLikeListingPath(pathname)) {
      anchors.push({ el: $(el), href, abs });
    }
  });

  if (anchors.length < 2) return null;

  // 2. De-duplicate by abs URL (some pages link the same listing 2-3 times via
  //    image + title + "view" anchors all inside one card).
  const seenUrl = new Set<string>();
  const uniqueAnchors = anchors.filter(a => (seenUrl.has(a.abs) ? false : (seenUrl.add(a.abs), true)));
  if (uniqueAnchors.length < 2) return null;

  // 2.5 Filter out anchors that look like agency/agent profile links rather
  // than property detail pages. Many real-estate portals link agency listings
  // alongside actual property listings — we want only the latter.
  const NEGATIVE_KEYWORDS = /(agencija|agencije|agency|agencies|agent|agenti|agents|broker|broker-?id)/i;
  const filteredAnchors = uniqueAnchors.filter(a => {
    let pn = '';
    try { pn = new URL(a.abs).pathname.toLowerCase(); } catch { return false; }
    return !NEGATIVE_KEYWORDS.test(pn);
  });
  if (filteredAnchors.length < 2) return null;

  // 3. For each anchor, walk up to find the closest ancestor with a class that
  //    looks like a listing card (e.g. ".listing-item", ".oglas", ".property-card").
  //    Score class names by how listing-y they sound.
  const cardKeywords = /(listing|oglas|nekretnin|propert|imovin|imobil|estate|stan|kuca|item|card|result|search)/i;

  const findCardAncestor = (el: cheerio.Cheerio<AnyNode>): { selector: string; classNames: string[] } | null => {
    let cur = el.parent();
    let depth = 0;
    while (cur.length && depth < 8) {
      const tag = (cur.get(0) as { tagName?: string } | undefined)?.tagName?.toLowerCase() ?? '';
      const cls = (cur.attr('class') || '').trim();
      if (cls) {
        const classes = cls.split(/\s+/).filter(c => cardKeywords.test(c));
        if (classes.length > 0 && (tag === 'div' || tag === 'article' || tag === 'li' || tag === 'section')) {
          return { selector: `${tag}.${classes[0]}`, classNames: classes };
        }
      }
      cur = cur.parent();
      depth++;
    }
    return null;
  };

  // 4. Tally which selector covers the most anchors → that's the listing card.
  const selectorCounts = new Map<string, number>();
  for (const a of filteredAnchors) {
    const card = findCardAncestor(a.el);
    if (!card) continue;
    selectorCounts.set(card.selector, (selectorCounts.get(card.selector) ?? 0) + 1);
  }

  let listingItemSelector: string | null = null;
  let bestCount = 0;
  for (const [sel, count] of selectorCounts) {
    if (count > bestCount) { bestCount = count; listingItemSelector = sel; }
  }

  // 5. Fallback: if no class-based match, group anchors by their immediate
  //    parent's tag-path (e.g. "div > div > article") and use that.
  if (!listingItemSelector || bestCount < 2) {
    // Try article tag (semantic listings) or li (list-based grids)
    const articleCount = $('article').length;
    const liInUlCount = $('ul li').length;
    if (articleCount >= 2 && articleCount <= 200) {
      listingItemSelector = 'article';
      bestCount = articleCount;
    } else if (liInUlCount >= 2 && liInUlCount <= 200) {
      // Find a UL whose LIs each contain a listing link
      let bestLi = '';
      let bestLiCount = 0;
      $('ul').each((_, ul) => {
        const lis = $(ul).find('> li');
        let count = 0;
        lis.each((__, li) => {
          if ($(li).find('a[href]').filter((___, a) => looksLikeListingPath(new URL($(a).attr('href') || '', pageUrl).pathname || '')).length) count++;
        });
        if (count > bestLiCount) {
          bestLiCount = count;
          const ulCls = ($(ul).attr('class') || '').split(/\s+/)[0];
          bestLi = ulCls ? `ul.${ulCls} > li` : 'ul > li';
        }
      });
      if (bestLi && bestLiCount >= 2) { listingItemSelector = bestLi; bestCount = bestLiCount; }
    }
  }

  if (!listingItemSelector || bestCount < 2) return null;

  // 6. Now figure out per-card child selectors using the first matched card as a probe.
  const firstCard = $(listingItemSelector).first();
  if (!firstCard.length) return null;

  const probeText = (sel: string): string | undefined => {
    const t = firstCard.find(sel).first().text().trim();
    return t || undefined;
  };

  // Title: most prominent heading inside the card
  let titleSel: string | undefined;
  for (const candidate of ['h1', 'h2', 'h3', 'h4', '[class*="title"]', '[class*="name"]', '[class*="naslov"]']) {
    if (probeText(candidate)) { titleSel = candidate; break; }
  }

  // Price: look for currency symbols/keywords in any child element's text
  let priceSel: string | undefined;
  const priceClassCandidates = ['[class*="price"]', '[class*="cijena"]', '[class*="cena"]', '[class*="preis"]'];
  for (const candidate of priceClassCandidates) {
    if (probeText(candidate)) { priceSel = candidate; break; }
  }
  if (!priceSel) {
    // Fall back: find any descendant whose text contains a currency mark
    firstCard.find('*').each((_, el) => {
      if (priceSel) return;
      const text = $(el).contents().filter((__, n) => n.type === 'text').text().trim();
      if (/[€$£]|EUR\b|RSD\b|HRK\b|BAM\b|RON\b|BGN\b|MKD\b|kn\b/i.test(text) && /\d/.test(text)) {
        const cls = ($(el).attr('class') || '').split(/\s+/)[0];
        const tag = (el as { tagName?: string }).tagName?.toLowerCase() ?? 'span';
        priceSel = cls ? `${tag}.${cls}` : tag;
      }
    });
  }

  // Image: first <img> inside the card
  const imageSel = firstCard.find('img').first().length ? 'img|attr:src' : undefined;

  // Description: first paragraph or [class*="desc"]
  let descSel: string | undefined;
  for (const candidate of ['[class*="desc"]', '[class*="opis"]', 'p']) {
    if (probeText(candidate)) { descSel = candidate; break; }
  }

  // 7. Build a sample object from the first card so the wizard can show a preview.
  const linkAnchorInCard = firstCard.find('a[href]').filter((_, a) => {
    const href = $(a).attr('href') || '';
    let pn: string;
    try { pn = new URL(href, pageUrl).pathname; } catch { return false; }
    return looksLikeListingPath(pn);
  }).first();
  const linkHref = linkAnchorInCard.attr('href') || '';
  // Match the listing links by their first meaningful path segment — skipping a
  // language prefix, which every link on a multilingual site shares.
  const linkSegment = (() => {
    try {
      const segs = new URL(linkHref, pageUrl).pathname.split('/').filter(Boolean);
      const seg = segs.length > 1 && LOCALE_SEGMENT_RE.test(segs[0]) ? segs[1] : segs[0];
      return seg ? `/${seg}` : '';
    } catch { return ''; }
  })();
  const linkSelector = linkAnchorInCard.is('a') && linkSegment ? `a[href*="${linkSegment}"]|attr:href` : 'a|attr:href';

  const sample: Record<string, unknown> = {
    title: titleSel ? probeText(titleSel) : undefined,
    price: priceSel ? probeText(priceSel) : undefined,
    description: descSel ? probeText(descSel) : undefined,
    image: imageSel ? firstCard.find('img').first().attr('src') : undefined,
    url: linkHref ? new URL(linkHref, pageUrl).toString() : undefined,
  };

  return {
    selectors: {
      listingItem: listingItemSelector,
      link: linkSelector,
      title: titleSel,
      price: priceSel,
      image: imageSel,
      description: descSel,
    },
    sample,
    count: bestCount,
  };
};

/**
 * Detect pagination in the fetched HTML.
 *
 * Returns either:
 *  - { type: 'nextSelector', selector } — a CSS selector for the "next page" anchor
 *  - { type: 'pageParam', param }       — a URL query param like "page" or "str"
 *  - null when no pagination is found
 */
export const detectPagination = (
  html: string,
  pageUrl: string
): { type: 'nextSelector'; selector: string } | { type: 'pageParam'; param: string } | null => {
  const $ = cheerio.load(html);

  // 1. <link rel="next"> is the most reliable (SEO standard)
  const linkNext = $('link[rel="next"]').attr('href');
  if (linkNext) {
    try {
      const nextUrl = new URL(linkNext, pageUrl);
      const currentUrl = new URL(pageUrl);
      // If next URL adds/changes a query param → use pageParam
      for (const [key, val] of nextUrl.searchParams) {
        if (!currentUrl.searchParams.has(key) || currentUrl.searchParams.get(key) !== val) {
          const n = parseInt(val, 10);
          if (Number.isFinite(n) && n >= 1 && n <= 9999) {
            return { type: 'pageParam', param: key };
          }
        }
      }
    } catch { /* ignore */ }
    return { type: 'nextSelector', selector: 'link[rel="next"]' };
  }

  // 2. Anchor/button with rel="next" attribute
  //    Keep rel="next" in the selector: the anchor's class alone (Bootstrap's
  //    `page-link`) matches every pager link, "‹ previous" included.
  if ($('a[rel~="next"]').length) {
    return { type: 'nextSelector', selector: 'a[rel~="next"]' };
  }

  // 3. Common class patterns for "next page" anchors
  const nextCandidates = [
    'a[class*="next-page"]', 'a[class*="nextPage"]', 'a[class*="next_page"]',
    'a[class*="pagination-next"]', 'a[class*="pager-next"]',
    '.pagination a.next', '.pager a.next', 'nav.pagination a.next',
    'a.next', '.next > a', '[class*="pagination"] a[class*="next"]',
    // Albanian / Balkan portals
    'a[class*="sledeća"]', 'a[class*="sljedeca"]', 'a[class*="naredna"]',
  ];
  for (const sel of nextCandidates) {
    if ($(sel).length > 0 && $(sel).attr('href')) {
      return { type: 'nextSelector', selector: sel };
    }
  }

  // 4. Common aria-label / title attributes
  const ariaNext = $('a[aria-label*="Next"], a[aria-label*="next"], a[title*="Next"], a[title*="next"]');
  if (ariaNext.length && ariaNext.attr('href')) {
    return { type: 'nextSelector', selector: 'a[aria-label*="Next"]' };
  }

  // 5. URL-based: if the current URL has ?page=N or ?str=N, derive pageParam
  try {
    const cu = new URL(pageUrl);
    for (const [key, val] of cu.searchParams) {
      const n = parseInt(val, 10);
      if (/^(page|p|str|offset|start|from|seite|pagina|pagine|pg)$/i.test(key) &&
          Number.isFinite(n) && n >= 0 && n <= 9999) {
        return { type: 'pageParam', param: key };
      }
    }
  } catch { /* ignore */ }

  // 6. Path-based: URL ends in /page/N or /p/N or /N
  const pathPageMatch = pageUrl.match(/\/(page|p|str|seite|pagina)\/(\d+)\/?$/i);
  if (pathPageMatch) {
    // Can't use pageParam for path-based pagination — caller must use nextSelector or skip
    // Look for a next anchor whose href matches the same pattern
    const nextNum = parseInt(pathPageMatch[2], 10) + 1;
    const nextPath = `${pathPageMatch[1]}/${nextNum}`;
    const pathNext = $(`a[href*="/${nextPath}"]`).first();
    if (pathNext.length) {
      const cls = (pathNext.attr('class') || '').split(/\s+/).filter(Boolean);
      return { type: 'nextSelector', selector: cls.length ? `a.${cls[0]}` : `a[href*="/${nextPath}"]` };
    }
  }

  return null;
};
