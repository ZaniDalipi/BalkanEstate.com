process.env.SKIP_TEST_DB = 'true';

import { DEFAULT_ENGINE_CONFIG } from '../domain/config';
import { runValuation } from '../domain/valuationEngine';
import { segmentOf } from '../domain/marketZones';
import { NOW, cluster, monthsAgo, record, subject } from './fixtures';

const run = (s = subject(), records = [] as ReturnType<typeof record>[], profile: Parameters<typeof runValuation>[3]['profile'] = 'capital') =>
  runValuation(s, records, DEFAULT_ENGINE_CONFIG, { profile, now: NOW });

describe('valuation engine — evidence thresholds', () => {
  it('returns no figure at all with fewer than 3 comparables', () => {
    const out = run(subject(), cluster(2, { lat: 41.998, lng: 21.425 }, () => ({ eur: 140_000 })));
    expect(out.status).toBe('INSUFFICIENT_DATA');
    expect(out.estimate).toBeNull();
  });

  it('gives a range but no point estimate with 3–5 comparables', () => {
    const out = run(subject(), cluster(4, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 130_000 + i * 5_000 })));
    expect(out.status).toBe('LIMITED_MARKET_EVIDENCE');
    expect(out.estimate?.value).toBeNull();
    expect(out.estimate!.low).toBeLessThan(out.estimate!.high);
  });

  it('labels a listings-only estimate as asking-price based, never as transaction based', () => {
    const out = run(subject(), cluster(14, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 140_000 + (i % 4) * 3_000 })));
    expect(out.status).toBe('ASKING_PRICE_ESTIMATE');
    expect(out.estimate!.value).toBeGreaterThan(130_000);
    expect(out.estimate!.value).toBeLessThan(160_000);
    expect(out.limitations).toEqual(expect.arrayContaining(['ASKING_PRICES_ONLY', 'NO_VERIFIED_TRANSACTIONS', 'RANGE_NOT_CALIBRATED']));
    expect(out.estimate!.rangeKind).toBe('comparable_dispersion');
  });

  it('is transaction based when verified sales carry most of the weight', () => {
    const recs = cluster(10, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 135_000 + i * 1_000, category: 'VERIFIED_TRANSACTION', verificationStatus: 'verified', transactionDate: monthsAgo(4) }));
    expect(run(subject(), recs).status).toBe('TRANSACTION_BASED_ESTIMATE');
  });

  it('count alone does not decide: widely dispersed evidence is limited', () => {
    const recs = cluster(14, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: i % 2 === 0 ? 70_000 : 200_000 }));
    const out = run(subject(), recs);
    expect(out.status).toBe('LIMITED_MARKET_EVIDENCE');
    expect(out.limitations).toContain('HIGH_PRICE_DISPERSION');
  });

  it('is reproducible: same inputs in any order give the same result', () => {
    const recs = cluster(12, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 120_000 + i * 2_500 }));
    const a = run(subject(), recs);
    const b = run(subject(), [...recs].reverse());
    expect(b).toEqual(a);
  });
});

describe('valuation engine — data cleaning', () => {
  const base = { lat: 41.998, lng: 21.425 };

  it('rejects rentals, test listings, negotiable-without-price, placeholders and bad areas with a reason each', () => {
    const recs = [
      record({ ...base, listingType: 'rent', eur: 500 }),
      record({ ...base, isTest: true }),
      record({ ...base, negotiable: true, priceOriginalMinor: 0 }),
      record({ ...base, eur: 1 }),
      record({ ...base, eur: 999_999 }),
      record({ ...base, areaSqm: 0 }),
      record({ ...base, currency: 'MKD', eurRate: null }),
    ];
    const reasons = run(subject(), recs).audit.rejected.map((r) => r.reason).sort();
    expect(reasons).toEqual(['INVALID_AREA', 'NEGOTIABLE_NO_PRICE', 'PLACEHOLDER_PRICE', 'PLACEHOLDER_PRICE', 'RENTAL', 'TEST_LISTING', 'UNCONVERTIBLE_CURRENCY']);
  });

  it('converts other currencies through the recorded rate', () => {
    // 61.5 MKD = 1 EUR → 8,610,000 MKD ≈ €140,000
    const recs = cluster(12, base, () => ({ currency: 'MKD', eurRate: 1 / 61.5, priceOriginalMinor: 861_000_000 }));
    const out = run(subject(), recs);
    expect(out.estimate!.ppsqm).toBe(2000);
  });

  it('never crosses a national border', () => {
    const recs = cluster(12, base, () => ({ countryCode: 'XK', eur: 140_000 }));
    const out = run(subject(), recs);
    expect(out.status).toBe('INSUFFICIENT_DATA');
    expect(out.audit.rejected.every((r) => r.reason === 'CROSS_BORDER')).toBe(true);
  });

  it('keeps one record per physical unit advertised twice', () => {
    const one = record({ ...base, eur: 140_000, floor: 4 });
    const repost = record({ ...base, eur: 138_000, floor: 4, observedAt: monthsAgo(1) });
    const out = run(subject(), [one, repost]);
    const dup = out.audit.rejected.find((r) => r.reason === 'DUPLICATE');
    expect(dup).toBeDefined();
    expect(dup!.duplicateOf).toBe(repost.id);
  });

  it('excludes the subject property itself', () => {
    const own = record({ ...base, areaSqm: 70, floor: 3 });
    const out = run(subject({ ownListingId: own.id }), [own]);
    expect(out.audit.rejected[0].reason).toBe('SUBJECT_PROPERTY');
  });

  it('rejects implausible price per m² that signals a wrong unit (sq ft stored as m²)', () => {
    // 70 m² entered as 753 "m²" (square feet) → €186/m², below the apartment floor
    const out = run(subject(), [record({ ...base, areaSqm: 753, eur: 140_000 })]);
    expect(out.audit.rejected[0].reason).toBe('AREA_NOT_COMPARABLE');
    const out2 = run(subject({ areaSqm: 700 }), [record({ ...base, areaSqm: 753, eur: 100_000 })]);
    expect(out2.audit.rejected[0].reason).toBe('IMPLAUSIBLE_PRICE_PER_SQM');
  });

  it('caps one development so it cannot become the whole market', () => {
    const dev = cluster(10, base, (i) => ({ eur: 210_000 + i * 100, developmentId: 'dev1', agencyId: 'ag1' }));
    const others = cluster(6, { lat: 41.9985, lng: 21.4255 }, (i) => ({ eur: 130_000 + i * 1_000 }));
    const out = run(subject(), [...dev, ...others]);
    const devShare = out.comparables.filter((c) => dev.some((d) => d.id === c.id)).reduce((s, c) => s + c.weight, 0);
    expect(devShare).toBeLessThanOrEqual(0.351);
    expect(out.limitations).toContain('SINGLE_SOURCE_CAPPED');
    // units of one development count at most twice as independent evidence
    expect(out.evidence.independentCount).toBe(8);
  });

  it('down-weights but keeps a legitimately premium comparable', () => {
    const recs = cluster(12, base, (i) => ({ eur: i === 0 ? 230_000 : 140_000 + i * 500 }));
    const out = run(subject(), recs);
    const premium = out.comparables.find((c) => c.id === recs[0].id);
    expect(premium?.flags).toContain('PRICE_UNUSUAL_FOR_AREA');
  });
});

describe('valuation engine — geography', () => {
  it('values Ohrid lakefront from lakefront evidence, not inland Ohrid', () => {
    expect(segmentOf('mk-ohrid', 41.1125, 20.7975)).toContain('waterfront');
    expect(segmentOf('mk-ohrid', 41.1260, 20.7990)).toContain('inland');
    const lake = cluster(12, { lat: 41.1122, lng: 20.7962 }, (i) => ({ cityId: 'mk-ohrid', eur: 210_000 + i * 2_000 }));
    const inland = cluster(15, { lat: 41.1265, lng: 20.7985 }, (i) => ({ cityId: 'mk-ohrid', eur: 90_000 + i * 1_000 }));
    const out = run(subject({ cityId: 'mk-ohrid', lat: 41.1124, lng: 20.7970 }), [...lake, ...inland], 'lake');
    expect(out.estimate!.value).toBeGreaterThan(190_000);
    expect(out.comparables.every((c) => lake.some((l) => l.id === c.id))).toBe(true);
    expect(out.limitations).not.toContain('SEGMENT_CROSSED');
  });

  it('keeps Tirana Blloku and suburban Tirana apart', () => {
    const blloku = cluster(12, { lat: 41.3180, lng: 19.8140 }, (i) => ({ countryCode: 'AL', cityId: 'al-tirana', eur: 260_000 + i * 2_000 }));
    const suburb = cluster(15, { lat: 41.3400, lng: 19.8500 }, (i) => ({ countryCode: 'AL', cityId: 'al-tirana', eur: 85_000 + i * 1_000 }));
    const out = run(subject({ countryCode: 'AL', cityId: 'al-tirana', lat: 41.3190, lng: 19.8160 }), [...blloku, ...suburb]);
    expect(out.estimate!.value).toBeGreaterThan(240_000);
  });

  it('separates Skopje Centar from peripheral neighbourhoods', () => {
    const centar = cluster(12, { lat: 41.9960, lng: 21.4300 }, (i) => ({ eur: 180_000 + i * 1_000 }));
    const periphery = cluster(12, { lat: 42.0150, lng: 21.3700 }, (i) => ({ eur: 80_000 + i * 1_000 }));
    const out = run(subject({ lat: 41.9965, lng: 21.4310 }), [...centar, ...periphery]);
    expect(out.estimate!.value).toBeGreaterThan(170_000);
  });

  it('Saranda sea-view: crossing into inland stock only when nothing else exists, and says so', () => {
    const inland = cluster(12, { lat: 39.8810, lng: 20.0120 }, (i) => ({ countryCode: 'AL', cityId: 'al-sarande', eur: 70_000 + i * 1_000 }));
    const out = run(subject({ countryCode: 'AL', cityId: 'al-sarande', lat: 39.8745, lng: 20.0040, views: ['sea'] }), inland, 'coastal');
    expect(out.limitations).toContain('SEGMENT_CROSSED');
    expect(out.status).not.toBe('TRANSACTION_BASED_ESTIMATE');
  });

  it('Budva waterfront vs hillside uses the waterfront band', () => {
    expect(segmentOf('me-budva', 42.2835, 18.8440)).toContain('waterfront');
    expect(segmentOf('me-budva', 42.2960, 18.8420)).toContain('inland');
  });

  it('rural Resen with three listings in a wide radius gives no precise estimate', () => {
    const recs = cluster(3, { lat: 41.0889, lng: 21.0122 }, (i) => ({ cityId: 'mk-resen', eur: 40_000 + i * 8_000 }));
    const out = run(subject({ cityId: 'mk-resen', lat: 41.095, lng: 21.02, locationPrecision: 'city' }), recs, 'rural');
    expect(out.estimate?.value ?? null).toBeNull();
    expect(['LIMITED_MARKET_EVIDENCE', 'INSUFFICIENT_DATA']).toContain(out.status);
  });

  it('missing coordinates on a comparable is a rejection, not a guess', () => {
    const out = run(subject(), [record({ lat: undefined, lng: undefined })]);
    expect(out.audit.rejected[0].reason).toBe('MISSING_COORDINATES');
  });
});

describe('valuation engine — categories and unknowns', () => {
  it('does not value commercial property with apartment price per m²', () => {
    const out = run(subject({ type: 'commercial' }), cluster(20, { lat: 41.998, lng: 21.425 }, () => ({})));
    expect(out.status).toBe('UNSUPPORTED_PROPERTY_TYPE');
    expect(out.unsupportedReason).toBe('income-approach-required');
    expect(out.estimate).toBeNull();
  });

  it('values houses on building area only; a record measured on its plot is not a comparable', () => {
    const plot = cluster(12, { lat: 41.998, lng: 21.425 }, () => ({ propertyType: 'house', areaBasis: 'total', areaSqm: 150 }));
    const out = run(subject({ type: 'house', areaSqm: 150 }), plot);
    expect(out.audit.rejected.every((r) => r.reason === 'AREA_BASIS_MISMATCH')).toBe(true);
  });

  it('treats unknown amenities as unknown: they neither help nor hurt', () => {
    const recs = cluster(12, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 140_000 + i * 500, hasParking: true }));
    const unknown = run(subject({ hasParking: null }), recs);
    expect(unknown.missingInformation).toContain('hasParking');
    expect(unknown.adjustments).toHaveLength(0);
  });

  it('learns a parking adjustment only from enough local evidence on both sides', () => {
    const withP = cluster(9, { lat: 41.998, lng: 21.425 }, () => ({ eur: 154_000, hasParking: true }));
    const without = cluster(9, { lat: 41.9982, lng: 21.4252 }, (i) => ({ eur: 140_000, hasParking: false, floor: 20 + i }));
    const out = run(subject({ hasParking: true }), [...withP, ...without]);
    expect(out.adjustments[0]).toMatchObject({ feature: 'hasParking', effectPct: 10 });
    expect(out.factors.positive[0].code).toBe('HAS_PARKING');
    const few = run(subject({ hasParking: true }), [...withP.slice(0, 3), ...without]);
    expect(few.adjustments).toHaveLength(0);
    expect(few.limitations).toContain('ADJUSTMENT_NOT_SUPPORTED_BY_EVIDENCE');
  });

  it('values a new development unit against the development but with limited independence', () => {
    const units = cluster(8, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 150_000 + i * 1_000, developmentId: 'devX', yearBuilt: 2026, condition: 'new' }));
    const out = run(subject({ yearBuilt: 2026, condition: 'new' }), units);
    expect(out.evidence.independentCount).toBe(2);
    expect(out.status).toBe('INSUFFICIENT_DATA');
  });

  it('luxury villas compare only with luxury/villa building prices', () => {
    const villas = cluster(8, { lat: 42.29, lng: 18.85 }, (i) => ({ countryCode: 'ME', cityId: 'me-budva', propertyType: 'luxury-villa', areaBasis: 'building', areaSqm: 300, eur: 1_500_000 + i * 50_000 }));
    const flats = cluster(10, { lat: 42.29, lng: 18.85 }, () => ({ countryCode: 'ME', cityId: 'me-budva', eur: 200_000 }));
    const out = run(subject({ type: 'luxury-villa', countryCode: 'ME', cityId: 'me-budva', lat: 42.2905, lng: 18.8505, areaSqm: 300, landAreaSqm: 800 }), [...villas, ...flats], 'coastal');
    expect(out.comparables.every((c) => c.propertyType === 'luxury-villa')).toBe(true);
    expect(out.estimate!.value).toBeGreaterThan(1_400_000);
  });

  it('approximate location widens the range and is reported', () => {
    const recs = cluster(14, { lat: 41.998, lng: 21.425 }, (i) => ({ eur: 140_000 + (i % 4) * 3_000 }));
    const exact = run(subject(), recs);
    const approx = run(subject({ locationPrecision: 'neighbourhood' }), recs);
    expect(approx.estimate!.high - approx.estimate!.low).toBeGreaterThan(exact.estimate!.high - exact.estimate!.low);
    expect(approx.limitations).toContain('APPROXIMATE_LOCATION');
  });
});
