import { describe, expect, it } from 'vitest';
import type { CityMarketData, Property } from '@/src/shared/types';
import { shuffled } from '../domain/shuffle';
import { featuredScore, pickFeaturedProperties } from '../domain/featuredPicks';
import { podium, PODIUM_ORDER } from '../domain/leaderboard';
import { pickDiverseCities, STATIC_CITY_SEEDS } from '../domain/popularCities';
import { FALLBACK_TESTIMONIALS, toTestimonials, type ApiTestimonial } from '../domain/testimonials';
import { FALLBACK_NEWS, NEWS_COUNTRIES, newsInCountry, toNewsItems } from '../domain/news';
import { daysLeft, lowestPrice, offerTone } from '../domain/specialOffers';

/** A deterministic stand-in for Math.random. */
const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

describe('shuffled', () => {
  it('returns a reordered copy with the same items and leaves the source alone', () => {
    const source = [1, 2, 3, 4, 5, 6];
    const out = shuffled(source, seeded(7));
    expect([...out].sort()).toEqual(source);
    expect(source).toEqual([1, 2, 3, 4, 5, 6]);
    expect(out).not.toBe(source);
  });

  it('is Fisher-Yates from the end: random 0 rotates the first item to the end', () => {
    expect(shuffled([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
  });
});

describe('featuredScore / pickFeaturedProperties', () => {
  const p = (over: Partial<Property>): Property => ({ id: 'x', status: 'active', images: [], ...over }) as Property;

  it('adds the tier (only when promoted), the urgent badge and the photo band', () => {
    expect(featuredScore(p({ isPromoted: true, promotionTier: 'premium' }))).toBe(100);
    expect(featuredScore(p({ isPromoted: false, promotionTier: 'premium' }))).toBe(0);
    expect(featuredScore(p({ isPromoted: true, promotionTier: 'highlight', hasUrgentBadge: true }))).toBe(90);
    const imgs = (n: number) => Array.from({ length: n }, () => ({ url: 'u' })) as Property['images'];
    expect(featuredScore(p({ images: imgs(1) }))).toBe(10);
    expect(featuredScore(p({ images: imgs(3) }))).toBe(20);
    expect(featuredScore(p({ images: imgs(5) }))).toBe(30);
  });

  it('keeps active listings only, best first, at most six', () => {
    const list = [
      p({ id: 'sold', status: 'sold', isPromoted: true, promotionTier: 'premium' }),
      p({ id: 'plain' }),
      p({ id: 'featured', isPromoted: true, promotionTier: 'featured' }),
      p({ id: 'premium', isPromoted: true, promotionTier: 'premium' }),
      ...Array.from({ length: 6 }, (_, i) => p({ id: `more-${i}` })),
    ];
    const picked = pickFeaturedProperties(list);
    expect(picked).toHaveLength(6);
    expect(picked.slice(0, 2).map((x) => x.id)).toEqual(['premium', 'featured']);
    expect(picked.map((x) => x.id)).not.toContain('sold');
  });
});

describe('podium', () => {
  it('drops nameless entries, ranks by score, breaks ties, keeps three', () => {
    const rows = [
      { name: 'A', s: 5, n: 1 },
      { name: '', s: 99, n: 0 },
      { name: 'B', s: 9, n: 1 },
      { name: 'C', s: 5, n: 7 },
      { name: 'D', s: 1, n: 0 },
    ];
    const top = podium(rows, (r) => r.s, (a, b) => b.n - a.n);
    expect(top.map((r) => r.name)).toEqual(['B', 'C', 'A']);
  });

  it('draws second, first, third from left to right', () => {
    expect(PODIUM_ORDER).toEqual([1, 0, 2]);
  });
});

describe('pickDiverseCities', () => {
  const city = (id: string, country: string) => ({ ...STATIC_CITY_SEEDS[0], _id: id, city: id, country }) as CityMarketData;

  it('takes one city per country first, fills with seeds from other countries, then more API cities', () => {
    const api = [city('Tirana', 'Albania'), city('Durres', 'Albania'), city('Athens', 'Greece')];
    const picked = pickDiverseCities(api, 6, seeded(3));
    expect(picked).toHaveLength(6);
    expect(new Set(picked.map((c) => c.country)).size).toBe(6);
    expect(picked.slice(0, 2).map((c) => c.country).sort()).toEqual(['Albania', 'Greece']);
    expect(picked.slice(2).every((c) => c._id.startsWith('seed-'))).toBe(true);
  });

  it('repeats a country only once every country has been used', () => {
    const api = [city('Tirana', 'Albania'), city('Durres', 'Albania')];
    const picked = pickDiverseCities(api, 20, seeded(5));
    // 1 Albanian + one seed per seed country (6) + the second Albanian city
    expect(picked).toHaveLength(8);
    expect(picked[picked.length - 1].country).toBe('Albania');
  });

  it('is the same for the same randomness', () => {
    const api = [city('Tirana', 'Albania')];
    expect(pickDiverseCities(api, 6, seeded(9))).toEqual(pickDiverseCities(api, 6, seeded(9)));
  });
});

describe('toTestimonials', () => {
  const row = (over: Partial<ApiTestimonial>): ApiTestimonial =>
    ({ _id: 't1', name: 'Ana', rating: 5, quote: 'Great', ...over }) as ApiTestimonial;

  it('falls back to the samples when the server sent none', () => {
    expect(toTestimonials([])).toBe(FALLBACK_TESTIMONIALS);
  });

  it('clamps the rating to 1–5 and defaults the profession and country', () => {
    const [low, high] = toTestimonials([row({ rating: 0 }), row({ _id: 't2', rating: 9, profession: 'Agent', country: 'Albania' })]);
    expect(low).toMatchObject({ id: 't1', rating: 1, profession: 'User', country: '' });
    expect(high).toMatchObject({ id: 't2', rating: 5, profession: 'Agent', country: 'Albania' });
  });
});

describe('news', () => {
  it('maps articles: id fallbacks, the date, category and its gradient', () => {
    const base = { title: 'T', excerpt: 'E', country: 'Kosovo', countryCode: 'XK', source: 'S', sourceUrl: 'u', publishedAt: '2026-03-04T10:00:00Z' };
    const [a, b, c] = toNewsItems([
      { ...base, id: 'n1', category: 'tourism' },
      { ...base, _id: 'm2', category: '' },
      { ...base, category: 'unknown' },
    ]);
    expect(a).toMatchObject({ id: 'n1', date: '2026-03-04', category: 'tourism', imageGradient: 'bg-emerald-500' });
    expect(b).toMatchObject({ id: 'm2', category: 'market', imageGradient: 'from-slate-500 to-gray-400' });
    expect(c.id).toBe('2');
  });

  it('filters by country, and "All" keeps everything', () => {
    expect(newsInCountry(FALLBACK_NEWS, 'All')).toHaveLength(FALLBACK_NEWS.length);
    const albania = newsInCountry(FALLBACK_NEWS, 'Albania');
    expect(albania.length).toBeGreaterThan(0);
    expect(albania.every((n) => n.country === 'Albania')).toBe(true);
    expect(NEWS_COUNTRIES[0]).toBe('All');
  });
});

describe('special offers', () => {
  it('reads the tone from the gradient class, rose by default', () => {
    expect(offerTone('from-slate-900')).toBe('slate');
    expect(offerTone('from-blue-500')).toBe('cyan');
    expect(offerTone('from-orange-400')).toBe('amber');
    expect(offerTone('from-pink-500')).toBe('rose');
    expect(offerTone(undefined)).toBe('rose');
  });

  it('counts whole days left, never below zero', () => {
    const now = Date.parse('2026-01-01T00:00:00Z');
    expect(daysLeft(undefined, now)).toBeNull();
    expect(daysLeft('2026-01-02T12:00:00Z', now)).toBe(2);
    expect(daysLeft('2025-12-01T00:00:00Z', now)).toBe(0);
  });

  it('picks the cheapest priced duration, 30 days at €0 when none is priced', () => {
    expect(lowestPrice({ duration7: 20, duration30: 15, duration90: 15 })).toEqual({ price: 15, duration: '30' });
    expect(lowestPrice({})).toEqual({ price: 0, duration: '30' });
  });
});
