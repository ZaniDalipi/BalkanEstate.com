/**
 * Valuation page — official source links
 *
 * Pins the links checked on 2026-12-10. Two had died (Kosovo /en/, Montenegro
 * /en/ — both 404); the rest now open the property-price page rather than a
 * homepage. Every link must be https.
 */

import { describe, it, expect } from 'vitest';
import { COUNTRY_MARKET_REFERENCES } from '../features/valuation/data/officialMarketData';

describe('valuation official sources', () => {
  it('links only to https pages', () => {
    for (const ref of Object.values(COUNTRY_MARKET_REFERENCES)) {
      expect(new URL(ref.source.url).protocol).toBe('https:');
    }
  });

  it('uses the checked pages, not the links that had died', () => {
    expect(COUNTRY_MARKET_REFERENCES.XK.source.url).toBe('https://ask.rks-gov.net/');
    expect(COUNTRY_MARKET_REFERENCES.ME.source.url).toBe('https://www.monstat.org/eng/page.php?id=320&page_id=320');
    expect(COUNTRY_MARKET_REFERENCES.GR.source.url).toBe('https://fred.stlouisfed.org/series/QGRN628BIS');
  });
});
