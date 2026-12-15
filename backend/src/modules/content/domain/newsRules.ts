/**
 * Real-estate news rules. Pure: no Express, no Mongoose, no network.
 * Moved verbatim from the former `services/newsService.ts`.
 */

export const NEWS_CATEGORIES = ['market', 'investment', 'regulation', 'development', 'tourism'] as const;
export type NewsCategory = typeof NEWS_CATEGORIES[number];

/** Categorise a news item by keywords in its title and excerpt (first match wins). */
export function categorizeNews(title: string, excerpt: string): NewsCategory {
  const text = `${title} ${excerpt}`.toLowerCase();
  if (/invest|fund|foreign|capital|acquisition|roi/i.test(text)) return 'investment';
  if (/law|regulation|tax|policy|legislation|government|reform|registry/i.test(text)) return 'regulation';
  if (/develop|construct|build|project|luxury|new\s+build|waterfront/i.test(text)) return 'development';
  if (/touris|travel|nomad|vacation|rental|airbnb|holiday/i.test(text)) return 'tourism';
  return 'market';
}

export interface CountryMatch { country: string; countryCode: string }

/** Keywords → country, for regional feeds that cover several countries. */
const COUNTRY_KEYWORDS: { pattern: RegExp; country: string; countryCode: string }[] = [
  { pattern: /\b(albania|tirana|albanian|durres|vlore|saranda)\b/i, country: 'Albania', countryCode: 'AL' },
  { pattern: /\b(serbia|belgrade|serbian|novi sad)\b/i, country: 'Serbia', countryCode: 'RS' },
  { pattern: /\b(croatia|croatian|zagreb|dubrovnik|split)\b/i, country: 'Croatia', countryCode: 'HR' },
  { pattern: /\b(greece|greek|athens|thessaloniki|crete)\b/i, country: 'Greece', countryCode: 'GR' },
  { pattern: /\b(montenegro|montenegrin|podgorica|budva|kotor|tivat)\b/i, country: 'Montenegro', countryCode: 'ME' },
  { pattern: /\b(north macedonia|macedoni|skopje|ohrid)\b/i, country: 'North Macedonia', countryCode: 'MK' },
  { pattern: /\b(bulgaria|bulgarian|sofia|varna|plovdiv|burgas)\b/i, country: 'Bulgaria', countryCode: 'BG' },
  { pattern: /\b(kosovo|pristina|prizren)\b/i, country: 'Kosovo', countryCode: 'XK' },
  { pattern: /\b(slovenia|slovenian|ljubljana|maribor|piran)\b/i, country: 'Slovenia', countryCode: 'SI' },
  { pattern: /\b(bosnia|sarajevo|mostar|herzegov)\b/i, country: 'Bosnia and Herzegovina', countryCode: 'BA' },
  { pattern: /\b(romania|romanian|bucharest|cluj|timisoara)\b/i, country: 'Romania', countryCode: 'RO' },
];

/** The first Balkan country mentioned in the text, or null. */
export function detectCountry(text: string): CountryMatch | null {
  for (const kw of COUNTRY_KEYWORDS) {
    if (kw.pattern.test(text)) return { country: kw.country, countryCode: kw.countryCode };
  }
  return null;
}

/** Keep only real-estate items from general news feeds. */
export function isRealEstateRelated(title: string, description: string): boolean {
  const text = `${title} ${description}`.toLowerCase();
  return /real estate|property|housing|apartment|mortgage|rental|construction|development|invest|building|residential|commercial\s+space|home\s+price|house\s+price/i.test(text);
}

/** Excerpt stored for an item: the feed description (max 500 chars), else the title. */
export const newsExcerpt = (title: string, description: string): string => description.slice(0, 500) || title;

// ── List criteria ──────────────────────────────────────────────────────────

export interface NewsCriteria { country?: string; category?: string }

/** Public news list: `country=All` means every country. */
export const publicNewsCriteria = (query: Record<string, unknown>): NewsCriteria => {
  const { country, category } = query;
  const criteria: NewsCriteria = {};
  if (typeof country === 'string' && country && country !== 'All') criteria.country = country;
  if (typeof category === 'string' && category) criteria.category = category;
  return criteria;
};

/** Admin news list: filter by country only. */
export const adminNewsCriteria = (query: Record<string, unknown>): NewsCriteria => {
  const { country } = query;
  return typeof country === 'string' && country ? { country } : {};
};

/** Cleanup age in months: the requested whole number, else 3. */
export const cleanupMonths = (raw: unknown): number => parseInt(String(raw), 10) || 3;

/** Items published before this date are old enough to clean up. */
export const cleanupCutoff = (monthsOld: number, now: Date): Date => {
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - monthsOld);
  return cutoff;
};

// ── Feed items ─────────────────────────────────────────────────────────────

export interface NewsSource { country: string; countryCode: string }

/**
 * Country for an item from a dedicated feed, or null to skip the item.
 * - Items that are not about real estate are skipped.
 * - A single-country feed assigns that country (its code from `sources`).
 * - A regional feed assigns the first country the text mentions; none → skip.
 */
export function feedItemCountry(
  item: { title: string; description: string },
  feedCountries: string[],
  sources: NewsSource[],
): CountryMatch | null {
  if (!isRealEstateRelated(item.title, item.description)) return null;
  if (feedCountries.length === 1) {
    const src = sources.find(s => s.country === feedCountries[0]);
    return { country: src?.country || feedCountries[0], countryCode: src?.countryCode || '' };
  }
  return detectCountry(`${item.title} ${item.description}`);
}
