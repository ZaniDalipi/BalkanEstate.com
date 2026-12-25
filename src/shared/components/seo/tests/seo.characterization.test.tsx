/**
 * Characterization of the SEO head before its split: the title, meta,
 * canonical, robots, Open Graph and Twitter tags, the hreflang alternates
 * and the JSON-LD for a plain page, a listing (with a reduced price and a
 * tour), an agency, an agent and a results page; noindex from the page or
 * the route; extra JSON-LD; the language from i18n. Reads document.head
 * after Helmet writes it. Date is fixed (only Date is faked).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { SEO, RouteNoindexContext } from '@/src/shared/components/seo/SEO';

const lang = vi.hoisted(() => ({ current: 'en' }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: lang.current } }),
}));

type Props = React.ComponentProps<typeof SEO>;

const head = async (props: Props, routeNoindex = false) => {
  render(
    <HelmetProvider>
      <RouteNoindexContext.Provider value={routeNoindex}>
        <SEO {...props} />
      </RouteNoindexContext.Provider>
    </HelmetProvider>,
  );
  const title = props.title ? `${props.title} | BalkanEstateAI` : 'BalkanEstateAI';
  await waitFor(() => expect(document.title).toBe(title));
  await new Promise(r => setTimeout(r, 0));
  return document.head.innerHTML;
};
const jsonLd = () => [...document.head.querySelectorAll('script[type="application/ld+json"]')]
  .map(s => JSON.parse(s.textContent || '{}') as Record<string, unknown>);

beforeEach(() => { vi.useFakeTimers({ now: new Date('2024-06-21T10:00:00Z'), toFake: ['Date'] }); });
afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  lang.current = 'en';
  await waitFor(() => expect(document.head.querySelector('[data-rh]')).toBeNull());
  document.title = '';
});

describe('SEO (characterization)', () => {
  it('a plain page: defaults, canonical, hreflang and the website schema', async () => {
    expect(await head({})).toMatchSnapshot();
  });

  it('a titled page in Albanian with its own canonical, image and extra JSON-LD', async () => {
    lang.current = 'sq-AL';
    expect(await head({
      title: 'Guides', description: 'All guides', canonical: '/sq/guides/albania/?page=2', image: 'https://cdn.example/g.jpg',
      type: 'article', jsonLd: [{ '@type': 'Article', name: 'A' }, { '@type': 'CollectionPage' }],
    })).toMatchSnapshot();
  });

  it('noindex from the page or the route drops the hreflang links; alternates can be turned off', async () => {
    const a = await head({ title: 'Inbox', noindex: true });
    expect(a).toContain('content="noindex, follow"');
    expect(a).not.toContain('hreflang');
    cleanup();
    const b = await head({ title: 'Account' }, true);
    expect(b).toContain('content="noindex, follow"');
    cleanup();
    const c = await head({ title: 'Only English', alternates: false, canonical: 'https://elsewhere.example/x' });
    expect(c).toContain('href="https://elsewhere.example/x"');
    expect(c).not.toContain('hreflang');
  });

  it('a listing: product tags, the listing and video schemas', async () => {
    expect(await head({
      title: 'Sea-view flat', description: 'Two bedrooms', canonical: '/en/property/abc',
      property: {
        price: 150000, originalPrice: 180000, currency: 'EUR', bedrooms: 2, bathrooms: 1, sqft: 80,
        address: 'Rr. Butrinti 4', city: 'Sarandë', country: 'Albania', propertyType: 'Villa',
        images: ['https://cdn.example/1.jpg'], latitude: 39.87, longitude: 20.0, datePosted: 1700000000000,
        dateModified: '2024-01-02T00:00:00Z', videoUrl: 'https://video.example/v.mp4',
        virtualTour360Url: 'https://tour.example/t', listingType: 'rent',
      },
    })).toMatchSnapshot();
  });

  it('a bare listing: no price tags, today as the date, no video', async () => {
    await head({ title: 'Plot', property: { propertyType: 'unknown-type' } });
    expect(jsonLd()).toMatchSnapshot();
  });

  it('an agency and an agent, with and without ratings', async () => {
    await head({
      title: 'Agency 1', agency: {
        name: 'Adriatic Homes', logo: 'https://cdn.example/l.png', description: 'Coast', address: 'Main 1', city: 'Budva',
        country: 'Montenegro', phone: '+382', email: 'a@example.com', rating: 4.66, totalReviews: 12, totalProperties: 40,
        totalAgents: 6, website: 'https://adriatic.example', yearsFounded: 2010,
      },
    });
    const agency = jsonLd();
    cleanup();
    await head({ title: 'Agency 2', agency: { name: 'New', rating: 5, totalReviews: 0 } });
    const newAgency = jsonLd();
    cleanup();
    await head({
      title: 'Agent 1', agent: {
        name: 'Ana', image: 'https://cdn.example/a.jpg', description: 'Sea views', phone: '+355', email: 'ana@example.com',
        city: 'Tirana', country: 'Albania', rating: 4.9, totalReviews: 7, activeListings: 9, propertiesSold: 30,
        specializations: ['villas'], languages: ['sq', 'en'], yearsOfExperience: 8, agencyName: 'Adriatic Homes', agencySlug: 'adriatic-homes',
      },
    });
    const agent = jsonLd();
    cleanup();
    await head({ title: 'Agent 2', agent: { name: 'Bo', languages: [], specializations: [] } });
    expect([agency, newAgency, agent, jsonLd()]).toMatchSnapshot();
  });

  it('a results page lists at most 20 items; an empty one falls back to nothing', async () => {
    const results = Array.from({ length: 22 }, (_, i) => ({
      id: String(i), title: `Home ${i}`, url: i % 2 ? `/en/property/${i}` : `https://x.example/p/${i}`,
      image: i === 0 ? 'https://cdn.example/0.jpg' : undefined, price: i === 1 ? undefined : 1000 * i,
      currency: i === 2 ? 'USD' : undefined, city: 'Tirana', country: i === 3 ? undefined : 'Albania',
    }));
    await head({ title: 'Results', searchResults: results });
    const list = jsonLd();
    expect(list).toHaveLength(1);
    expect(list).toMatchSnapshot();
    cleanup();
    await head({ title: 'Results 2', searchResults: [] });
    expect(jsonLd()).toEqual([]);
  });
});
