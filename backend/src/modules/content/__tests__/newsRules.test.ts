process.env.SKIP_TEST_DB = 'true';

import {
  categorizeNews, cleanupCutoff, cleanupMonths, detectCountry, feedItemCountry, isRealEstateRelated, newsExcerpt,
  publicNewsCriteria, adminNewsCriteria,
} from '../domain/newsRules';
import { parseRssItems } from '../infrastructure/newsFeeds';

describe('news category', () => {
  it('uses the first matching keyword group', () => {
    expect(categorizeNews('Foreign investors buy flats', '')).toBe('investment');
    expect(categorizeNews('New property tax law', '')).toBe('regulation');
    expect(categorizeNews('Waterfront project starts', '')).toBe('development');
    expect(categorizeNews('Airbnb rules for holiday homes', '')).toBe('tourism');
    expect(categorizeNews('Prices steady', 'No change this month')).toBe('market');
    // Order matters: "investment" wins over "development".
    expect(categorizeNews('Fund backs development', '')).toBe('investment');
  });
});

describe('country detection', () => {
  it('finds the first Balkan country mentioned', () => {
    expect(detectCountry('New flats in Budva')).toEqual({ country: 'Montenegro', countryCode: 'ME' });
    expect(detectCountry('Skopje rents rise')).toEqual({ country: 'North Macedonia', countryCode: 'MK' });
    expect(detectCountry('Paris prices')).toBeNull();
  });
});

describe('dedicated feed items', () => {
  const sources = [{ country: 'Croatia', countryCode: 'HR' }];

  it('skips items that are not about real estate', () => {
    expect(isRealEstateRelated('Football results', 'Zagreb won')).toBe(false);
    expect(feedItemCountry({ title: 'Football results', description: 'Zagreb won' }, [], sources)).toBeNull();
  });

  it('uses the country of a single-country feed', () => {
    expect(feedItemCountry({ title: 'Housing prices', description: '' }, ['Croatia'], sources))
      .toEqual({ country: 'Croatia', countryCode: 'HR' });
    expect(feedItemCountry({ title: 'Housing prices', description: '' }, ['Atlantis'], sources))
      .toEqual({ country: 'Atlantis', countryCode: '' });
  });

  it('detects the country for regional feeds, else skips', () => {
    expect(feedItemCountry({ title: 'Apartment boom in Sofia', description: '' }, [], sources))
      .toEqual({ country: 'Bulgaria', countryCode: 'BG' });
    expect(feedItemCountry({ title: 'Apartment boom in Paris', description: '' }, [], sources)).toBeNull();
  });
});

describe('excerpt and cleanup', () => {
  it('uses the description (max 500 chars), else the title', () => {
    expect(newsExcerpt('Title', '')).toBe('Title');
    expect(newsExcerpt('Title', 'd'.repeat(600))).toHaveLength(500);
  });

  it('reads the cleanup age, defaulting to 3 months', () => {
    expect(cleanupMonths(6)).toBe(6);
    expect(cleanupMonths('12')).toBe(12);
    expect(cleanupMonths(undefined)).toBe(3);
    expect(cleanupMonths('abc')).toBe(3);
    expect(cleanupCutoff(3, new Date('2026-12-01T00:00:00Z')).toISOString()).toBe('2026-09-01T00:00:00.000Z');
  });
});

describe('news list criteria', () => {
  it('treats "All" as every country and ignores non-string values', () => {
    expect(publicNewsCriteria({ country: 'All', category: 'market' })).toEqual({ category: 'market' });
    expect(publicNewsCriteria({ country: ['a'], category: { $ne: 1 } })).toEqual({});
    expect(adminNewsCriteria({ country: 'Serbia', category: 'market' })).toEqual({ country: 'Serbia' });
  });
});

describe('RSS parsing', () => {
  it('reads CDATA and plain fields, strips HTML, drops incomplete items, keeps at most 8', () => {
    const item = (i: number) => `<item><title>T${i}</title><link>https://x/${i}</link></item>`;
    const xml = `<rss>
      <item><title><![CDATA[Big <news>]]></title><link> https://x/a </link><pubDate>Mon</pubDate>
        <source url="u">Src</source><description><![CDATA[<p>Hello</p> world]]></description></item>
      <item><title>No link</title></item>
      ${Array.from({ length: 10 }, (_, i) => item(i)).join('')}
    </rss>`;
    const items = parseRssItems(xml);
    expect(items[0]).toEqual({ title: 'Big <news>', link: 'https://x/a', pubDate: 'Mon', source: 'Src', description: 'Hello world' });
    // 8 items are read; the one without a link is dropped.
    expect(items).toHaveLength(7);
  });
});
