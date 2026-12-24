/**
 * Official price sources — the links cited next to every city price
 *
 * Pins the registry to what was checked on 2026-12-10: the BIS publishes
 * residential property prices for BG, GR, HR, MK, RO and RS only, FRED's
 * mirrors are the nominal "N" series (the old "D" IDs were 404s), and a
 * country without a BIS series must not claim one.
 */

import {
  OFFICIAL_PRICE_SOURCES,
  citedSourceUrl,
  fredSeriesUrl,
  getOfficialPriceSource,
} from '../modules/market/domain/officialPriceSources';
import { getOfficialSourceInfo } from '../modules/market/infrastructure/officialPriceDataService';

const BIS_COUNTRIES = ['Bulgaria', 'Croatia', 'Greece', 'North Macedonia', 'Romania', 'Serbia'];
const COUNTRIES = [...BIS_COUNTRIES, 'Albania', 'Bosnia and Herzegovina', 'Kosovo', 'Montenegro'];

describe('official price sources', () => {
  it('covers every country Explore Cities shows', () => {
    expect(Object.keys(OFFICIAL_PRICE_SOURCES).sort()).toEqual([...COUNTRIES].sort());
  });

  it('links only to https pages, never a placeholder', () => {
    for (const source of Object.values(OFFICIAL_PRICE_SOURCES)) {
      expect(new URL(source.url).protocol).toBe('https:');
    }
  });

  it('claims a BIS series only where the BIS publishes one', () => {
    const withBis = Object.entries(OFFICIAL_PRICE_SOURCES).filter(([, s]) => s.bis).map(([c]) => c).sort();
    expect(withBis).toEqual(BIS_COUNTRIES);
    for (const country of ['Albania', 'Bosnia and Herzegovina', 'Montenegro', 'Kosovo']) {
      expect(getOfficialPriceSource(country)?.name).not.toMatch(/BIS/);
    }
  });

  it('uses the FRED nominal series that matches each BIS country code', () => {
    for (const country of BIS_COUNTRIES) {
      const bis = getOfficialPriceSource(country)!.bis!;
      expect(bis.fredSeriesId).toBe(`Q${bis.refArea}N628BIS`);
    }
  });

  it('cites the FRED series where BIS has one, else the statistics office', () => {
    expect(citedSourceUrl('Serbia')).toBe('https://fred.stlouisfed.org/series/QRSN628BIS');
    expect(citedSourceUrl('Montenegro')).toBe('https://www.monstat.org/eng/page.php?id=320&page_id=320');
    expect(citedSourceUrl('Kosovo')).toBe('https://ask.rks-gov.net/');
    expect(citedSourceUrl('Atlantis')).toBeNull();
    expect(fredSeriesUrl('QHRN628BIS')).toBe('https://fred.stlouisfed.org/series/QHRN628BIS');
  });

  it('feeds the price service, with no "#" link for an unknown country', () => {
    expect(getOfficialSourceInfo('Croatia')).toEqual({
      name: 'Croatian Bureau of Statistics (DZS) + BIS',
      url: 'https://podaci.dzs.hr/en/statistics/prices/',
      bisSeriesId: 'QHRN628BIS',
    });
    expect(getOfficialSourceInfo('Atlantis').url).toBe('');
  });
});
