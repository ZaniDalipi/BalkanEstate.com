import type { CoverageItem } from '../../domain/attributes/feedCoverage';

export const TIMEOUT = 12_000;

export interface DetectResult {
  adapterType: 'rss' | 'jsonFeed' | 'jsonLd' | 'customApi' | 'xmlFeed' | 'htmlScrape';
  adapterConfig: Record<string, unknown>;
  fieldMap: Record<string, string>;
  /** One raw example item from the source (for preview). */
  sample?: Record<string, unknown>;
  /** Human-readable description of what was found. */
  hint: string;
  /** Which important fields the sample listing has (structured feeds only). */
  coverage?: CoverageItem[];
}

/**
 * Locale-prefix segments we strip before evaluating a path. These match the
 * common 2-letter ISO codes plus 5-letter `xx-yy` variants used by Balkan
 * portals (e.g. /sq-al/, /sr-rs/, /hr-hr/).
 */
export const LOCALE_SEGMENT_RE = /^([a-z]{2}|[a-z]{2}-[a-z]{2})$/i;

// Realistic browser UA — many Balkan portals block obvious bot UAs at the edge.
export const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export const buildBrowserHeaders = (url: string) => {
  let referer: string | undefined;
  try {
    const u = new URL(url);
    referer = `${u.protocol}//${u.host}/`;
  } catch { /* ignore */ }
  return {
    'User-Agent': BROWSER_UA,
    Accept:
      'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.9,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9,hr;q=0.8,sr;q=0.7,bs;q=0.7,sl;q=0.6,bg;q=0.6,mk;q=0.6',
    'Accept-Encoding': 'gzip, deflate, br',
    ...(referer ? { Referer: referer } : {}),
  };
};
