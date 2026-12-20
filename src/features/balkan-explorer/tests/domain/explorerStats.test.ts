import { describe, expect, it } from 'vitest';
import type { MarketCountrySummary, MarketHub } from '@/src/features/market-pages';
import { combineMarketHubs, formatCount } from '../../domain/explorerStats';

const place = (slug: string, count: number) => ({ slug, name: slug[0].toUpperCase() + slug.slice(1), count, indexableCount: count, indexable: true });
const country = (code: string, count: number, cities: ReturnType<typeof place>[] = []): MarketCountrySummary =>
  ({ ...place(code.toLowerCase(), count), code, cities });
const hub = (deal: 'sale' | 'rent', countries: MarketCountrySummary[]): MarketHub => ({ deal, countries, generatedAt: '2026-01-01T00:00:00Z' });

describe('combineMarketHubs', () => {
  const sale = hub('sale', [country('AL', 120, [place('tirana', 80), place('durres', 40)]), country('MK', 0)]);
  const rent = hub('rent', [country('AL', 30, [place('tirana', 25), place('vlore', 5)])]);
  const stats = combineMarketHubs(sale, rent);

  it('adds sale and rent into real totals', () => {
    expect(stats.AL).toMatchObject({ sale: 120, rent: 30, total: 150 });
  });

  it('merges the cities of both deals and orders them by listings', () => {
    expect(stats.AL.cities).toEqual([
      { slug: 'tirana', name: 'Tirana', count: 105 },
      { slug: 'durres', name: 'Durres', count: 40 },
      { slug: 'vlore', name: 'Vlore', count: 5 },
    ]);
  });

  it('keeps a country with no listings as zero, not as missing data', () => {
    expect(stats.MK).toEqual({ sale: 0, rent: 0, total: 0, cities: [] });
  });

  it('has nothing for a country neither overview mentions (the caller reads that as zero)', () => {
    expect(stats.GR).toBeUndefined();
  });

  it('keeps at most five cities', () => {
    const many = hub('sale', [country('RS', 60, ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s, i) => place(s, 10 - i)))]);
    expect(combineMarketHubs(many, hub('rent', []))['RS'].cities).toHaveLength(5);
  });
});

describe('formatCount', () => {
  it('is exact below a thousand and compact above', () => {
    expect(formatCount(87, 'en')).toBe('87');
    expect(formatCount(1240, 'en')).toBe('1.2K');
  });
});
