/**
 * Locale-prefix segments we strip before evaluating a path. These match the
 * common 2-letter ISO codes plus 5-letter `xx-yy` variants used by Balkan
 * portals (e.g. /sq-al/, /sr-rs/, /hr-hr/).
 */
export const LOCALE_SEGMENT_RE = /^([a-z]{2}|[a-z]{2}-[a-z]{2})$/i;

/**
 * URL-path fragments commonly used for individual listing detail pages
 * across Balkan / European real-estate sites. Used to discriminate
 * "listing card" anchors from navigation/footer/agency links.
 *
 * Trailing-dash variants (e.g. `/oglas-`) catch URL slugs like
 * `/oglas-stan-zagreb-12345` that don't have a path-segment break.
 */
const LISTING_URL_FRAGMENTS = [
  // Balkan
  '/oglas/', '/oglasi/', '/oglas-', '/oglasi-',
  '/nekretnina/', '/nekretnine/', '/nekretnina-', '/nekretnine-',
  '/imovina/', '/imobil/', '/imot/',
  '/objava/', '/objave/', '/objavi/',
  '/apartman/', '/apartmani/', '/apartman-',
  '/stan/', '/stanovi/', '/stan-', '/stanovi-',
  '/kuca/', '/kuće/', '/kuce/', '/kuca-', '/kuće-', '/kuce-',
  '/poslovni-prostor/', '/poslovni-',
  '/zemljiste/', '/zemljište/', '/zemljiste-',
  '/garaza/', '/garaza-',
  '/vikendica/', '/vikendica-',
  '/lokal/', '/lokali/',
  // English / generic
  '/listing/', '/listings/', '/listing-',
  '/property/', '/properties/', '/property-',
  '/real-estate/', '/realestate/',
  '/home/', '/homes/', '/house/', '/houses/',
  '/apartment/', '/apartments/', '/apt/',
  '/estate/', '/estates/',
  '/rental/', '/rentals/',
  '/for-sale/', '/for-rent/',
  '/sale/', '/rent/',
  '/detail/', '/details/', '/-detail-', '/detail-',
  // Romance / Germanic
  '/inmueble/', '/inmuebles/', '/casa/', '/pisos/', '/piso/', '/vivienda/',
  '/immobilien/', '/wohnung/', '/haus/',
  '/immobilier/', '/appartement/', '/maison/',
  '/imovel/', '/imoveis/',
  // Romanian
  '/anunt/', '/anuntul/', '/anunturi/', '/anunturi-',
  // Greek
  '/akinita/', '/akinhta/', '/diamerisma/',
  // Bulgarian
  '/imot/', '/imoti/', '/apartament/',
  // Common slug prefixes (single letter)
  '/p/', '/l/', '/o/', '/a/', '/h/',
];

/**
 * Path segments that, when they appear as the FIRST segment of the path,
 * mean we're looking at navigation/marketing/account pages rather than a
 * listing detail page. Compared against the leading segment only — never
 * substrings — so they don't accidentally reject e.g. `/listings/tag-xyz`.
 *
 * Kept tight on purpose: false negatives (rejecting real listings) are far
 * worse than false positives, because the adapter applies a second
 * `isValidListingItem` content check before persisting anything.
 *
 * Locale prefixes (e.g. `/en/`, `/sq-al/`) are stripped before this check.
 */
const NON_LISTING_LEADING_SEGMENTS = new Set<string>([
  // Auth / account
  'login', 'signin', 'register', 'signup', 'logout', 'auth',
  'account', 'profile', 'dashboard', 'my-account',
  // Marketing / static
  'about', 'about-us', 'contact', 'kontakt', 'help', 'faq', 'support',
  'terms', 'privacy', 'policy', 'legal', 'impressum',
  // System
  'sitemap', 'robots.txt', 'wp-admin', 'wp-login', 'admin',
  // Cart / checkout
  'cart', 'checkout',
]);

/**
 * File extensions that are clearly not listing pages.
 */
const NON_LISTING_EXTENSIONS = /\.(pdf|doc|docx|xls|xlsx|zip|rar|jpg|jpeg|png|gif|svg|webp|mp4|mp3|mov|avi|css|js|xml|json|txt)$/i;

/**
 * Returns true if the URL pathname looks like an individual real-estate
 * listing detail page.
 *
 * Strategy (positive-first — false negatives are far worse than false
 * positives because the adapter applies a second `isValidListingItem`
 * sanity check on the actual content):
 *
 *  1. Strip leading locale segment (`/en/`, `/sq-al/`, …)
 *  2. Reject extension-style asset URLs
 *  3. Reject only an explicit, tight blacklist of nav/account leading segments
 *  4. Reject obvious agency/agent profile pages (their leading segment alone)
 *  5. Accept any URL containing a known listing-y fragment
 *  6. Accept any path with a 3+ digit numeric segment (id-style detail URLs)
 */
export const looksLikeListingPath = (pathname: string): boolean => {
  if (!pathname || pathname === '/' || pathname.length < 3) return false;
  const lower = pathname.toLowerCase();
  if (NON_LISTING_EXTENSIONS.test(lower)) return false;

  // Drop leading slash and split into segments
  const rawSegments = lower.replace(/^\/+/, '').replace(/\/+$/, '').split('/');
  // Strip a leading locale segment (e.g. /en/property/123 → /property/123)
  const segments = rawSegments.length > 1 && LOCALE_SEGMENT_RE.test(rawSegments[0])
    ? rawSegments.slice(1)
    : rawSegments;
  if (segments.length === 0) return false;

  // Reject if the first segment is clearly nav/marketing
  if (NON_LISTING_LEADING_SEGMENTS.has(segments[0])) return false;
  // Reject `/agent/<slug>`, `/agency/<slug>` etc. (agency/agent profile pages)
  if (/^(agent|agents|agencija|agencije|agency|agencies|broker|brokers)$/.test(segments[0])) {
    return false;
  }

  // Permissive accept: any listing-y fragment anywhere in the path.
  if (LISTING_URL_FRAGMENTS.some((f) => lower.includes(f))) return true;

  // Numeric-id detail pages: /property/12345, /oglas/12345, /-12345, /id/12345
  if (/\/\d{3,}(?:[/-]|$)/.test(lower)) return true;
  // Slug + numeric id at end: /modern-apartment-zagreb-1234
  if (/-\d{3,}(?:[/-]|$)/.test(lower)) return true;

  return false;
};

/**
 * Pick a JSONPath to the listing's stable identifier. Walks the sample's
 * top-level keys and matches common id field names. Returns `$.id` as a
 * sensible default when nothing matches (the adapter falls back to a
 * synthetic id if the path resolves to null).
 */
export const detectIdPath = (sample: Record<string, unknown>): string => {
  const candidates = ['id', '_id', 'uid', 'uuid', 'identifier', 'listing_id', 'property_id', 'listingId', 'propertyId', 'sku', 'reference'];
  for (const key of candidates) {
    if (key in sample) {
      const val = sample[key];
      // Mongo extended JSON: { _id: { $oid: '...' } } — point at $oid so the adapter gets a string.
      if (val && typeof val === 'object' && !Array.isArray(val) && '$oid' in (val as Record<string, unknown>)) {
        return `$.${key}.$oid`;
      }
      return `$.${key}`;
    }
  }
  return '$.id';
};

/** Pick a JSONPath to the listing's canonical URL, falling back to `$.url`. */
export const detectUrlPath = (sample: Record<string, unknown>): string => {
  for (const key of ['url', 'link', 'permalink', 'href', 'listing_url', 'property_url', 'sourceUrl', 'source_url']) {
    if (key in sample && typeof sample[key] === 'string') return `$.${key}`;
  }
  return '$.url';
};
