/**
 * "Fetch 25" from a site whose pages are mostly not listings: the counter
 * stays at "X of 25" and the pages left out are reported with the reason.
 */

jest.mock('../../services/listingAdapters/httpClient', () => ({ httpGet: jest.fn() }));

import type { IListingSource } from '../../models/ListingSource';
import { httpGet } from '../../services/listingAdapters/httpClient';
import { JsonLdAdapter } from '../../services/listingAdapters/JsonLdAdapter';
import type { PageSkips } from '../../services/listingAdapters/pageSkips';

const listing = (name: string) =>
  `<html><head><script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'RealEstateListing', name,
    description: 'A sunny flat by the sea', url: `https://x.example/${name}`,
    offers: { '@type': 'Offer', price: 120000, priceCurrency: 'EUR' },
  })}</script></head><body>${name}</body></html>`;
const article = `<html><head><script type="application/ld+json">{"@type":"Article","headline":"News"}</script></head><body>news</body></html>`;
const plain = '<html><head><title>About us</title></head><body>about</body></html>';

const pages: Record<string, string | Error> = {
  'https://x.example/a': listing('a'),
  'https://x.example/news': article,
  'https://x.example/about': plain,
  'https://x.example/gone': new Error('404'),
  'https://x.example/busy': Object.assign(new Error('429'), { code: 'RATE_LIMITED' }),
  'https://x.example/b': listing('b'),
};

const source = {
  slug: 'skips', adapterType: 'jsonLd',
  adapterConfig: { listingUrls: Object.keys(pages), requestDelayMs: 0, respectRobotsTxt: false },
} as unknown as IListingSource;

beforeEach(() => {
  (httpGet as jest.Mock).mockImplementation(async (url: string) => {
    const page = pages[url];
    if (page instanceof Error) throw page;
    return { data: page };
  });
});

describe('JSON-LD fetch progress', () => {
  it('keeps the total at the limit and counts skipped pages by reason', async () => {
    const calls: Array<[number, number, PageSkips | undefined]> = [];
    const out = await new JsonLdAdapter().fetchListings(source, {
      limit: 2,
      onProgress: (total, done, skipped) => calls.push([total, done, skipped]),
    });

    expect(out.map((r) => r.url)).toEqual(['https://x.example/a', 'https://x.example/b']);
    expect(calls.every(([total]) => total === 2)).toBe(true);
    expect(calls.map(([, done]) => done)).toEqual([0, 1, 1, 1, 1, 1, 2]);
    expect(calls[calls.length - 1][2]).toEqual({ otherType: 1, noListingData: 1, loadFailed: 1, rateLimited: 1 });
  });

  it('counts pages read of every page when there is no limit', async () => {
    const calls: number[][] = [];
    await new JsonLdAdapter().fetchListings(source, { onProgress: (total, done) => calls.push([total, done]) });
    expect(calls[calls.length - 1]).toEqual([6, 6]);
  });
});
