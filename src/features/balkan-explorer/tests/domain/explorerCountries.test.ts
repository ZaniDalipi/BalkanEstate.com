import { describe, expect, it } from 'vitest';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { marketCountrySlug } from '@/src/features/market-pages/domain/marketRoutes';
import { COVERAGE_LINKS, EXPLORER_COUNTRIES, HUB_COUNTRY_CODE, findExplorerCountry, flagEmoji } from '../../domain/explorerCountries';

const TEN = ['AL', 'BA', 'BG', 'HR', 'GR', 'XK', 'ME', 'MK', 'RO', 'RS'];

describe('explorer countries', () => {
  it('are exactly the ten supported countries, taken from the app configuration', () => {
    expect(EXPLORER_COUNTRIES.map((c) => c.code).sort()).toEqual([...TEN].sort());
    expect(EXPLORER_COUNTRIES.map((c) => c.key)).toEqual(Object.keys(BALKAN_COUNTRIES));
  });

  it('build flags from the ISO code, Kosovo included', () => {
    expect(flagEmoji('AL')).toBe('🇦🇱');
    expect(flagEmoji('XK')).toBe('🇽🇰');
    expect(findExplorerCountry('kosovo')?.flag).toBe('🇽🇰');
  });

  it('use the slug the market pages use', () => {
    for (const c of EXPLORER_COUNTRIES) expect(c.marketSlug, c.key).toBe(marketCountrySlug(c.name));
  });

  it('look nothing up for an unknown key', () => {
    expect(findExplorerCountry('narnia')).toBeNull();
    expect(findExplorerCountry(null)).toBeNull();
  });

  it('link only supported countries, with North Macedonia as the hub', () => {
    expect(HUB_COUNTRY_CODE).toBe('MK');
    expect(COVERAGE_LINKS.length).toBeLessThanOrEqual(14);
    for (const [a, b] of COVERAGE_LINKS) { expect(TEN).toContain(a); expect(TEN).toContain(b); }
    expect(COVERAGE_LINKS.filter(([a]) => a === 'MK').length).toBeGreaterThanOrEqual(4);
  });
});
