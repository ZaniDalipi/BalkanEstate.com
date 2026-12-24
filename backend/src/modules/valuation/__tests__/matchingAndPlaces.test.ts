process.env.SKIP_TEST_DB = 'true';

import { recommendAgents, type AgentCandidate } from '../domain/agentMatching';
import { resolveCity, resolveCountryCode } from '../../../shared/places/places';
import { computeMetrics, dedupeByProperty, leakFreeEvidence, timeSplit, breakdown } from '../domain/backtest';

const agent = (over: Partial<AgentCandidate>): AgentCandidate => ({
  agentId: 'a', userId: 'u', agencyId: null, name: 'A', agencyName: null, photoUrl: null, licenseVerified: true, active: true,
  participation: null, serviceCityIds: ['mk-skopje'], office: null, languages: ['English'], similarListingsNearby: 0, listingsNearby: 0,
  verifiedSalesNearby: 0, categoryShare: null, priceSegmentShare: null, responseRate: null, medianResponseHours: null,
  verifiedReviewCount: 0, verifiedReviewAverage: null, ...over,
});
const subject = { cityId: 'mk-skopje', lat: 41.998, lng: 21.425, preferredLanguage: null };

describe('agent matching', () => {
  it('returns nothing rather than inventing agents when none qualify', () => {
    expect(recommendAgents([], subject, { rotationSeed: 's' }).recommendations).toEqual([]);
  });

  it('excludes suspended, opted-out, pending, unverified, inactive, full and out-of-area profiles', () => {
    const { recommendations, excluded } = recommendAgents([
      agent({ agentId: 's', participation: { status: 'suspended', capacity: 5, openReferrals: 0 } }),
      agent({ agentId: 'o', participation: { status: 'opted_out', capacity: 5, openReferrals: 0 } }),
      agent({ agentId: 'p', participation: { status: 'pending', capacity: 5, openReferrals: 0 } }),
      agent({ agentId: 'u', licenseVerified: false }),
      agent({ agentId: 'i', active: false }),
      agent({ agentId: 'f', participation: { status: 'approved', capacity: 2, openReferrals: 2 } }),
      agent({ agentId: 'far', serviceCityIds: ['al-tirana'] }),
    ], subject, { rotationSeed: 's' });
    expect(recommendations).toEqual([]);
    expect(excluded.map((e) => e.reason).sort()).toEqual(['AT_CAPACITY', 'INACTIVE', 'OPTED_OUT', 'OUTSIDE_SERVICE_AREA', 'PENDING_PARTICIPATION', 'SUSPENDED', 'UNVERIFIED']);
  });

  it('prefers local experience over a merely nearby office', () => {
    const { recommendations } = recommendAgents([
      agent({ agentId: 'office', office: { lat: 41.9981, lng: 21.4251 } }),
      agent({ agentId: 'expert', similarListingsNearby: 12, listingsNearby: 20, verifiedSalesNearby: 3 }),
    ], subject, { rotationSeed: 's' });
    expect(recommendations[0].agentId).toBe('expert');
    expect(recommendations[0].reasons).toContainEqual({ code: 'SIMILAR_LISTINGS_NEARBY', count: 12 });
  });

  it('agents without an office still match by service area, and reasons only state real data', () => {
    const { recommendations } = recommendAgents([agent({ agentId: 'nooffice' })], subject, { rotationSeed: 's' });
    expect(recommendations[0].officeDistanceKm).toBeNull();
    expect(recommendations[0].reasons).toEqual([{ code: 'SERVES_AREA' }]);
  });

  it('shows one agent per agency while alternatives exist', () => {
    const { recommendations } = recommendAgents([
      agent({ agentId: 'a1', agencyId: 'X', similarListingsNearby: 10 }),
      agent({ agentId: 'a2', agencyId: 'X', similarListingsNearby: 9 }),
      agent({ agentId: 'b1', agencyId: 'Y', similarListingsNearby: 2 }),
    ], subject, { rotationSeed: 's' });
    expect(recommendations.map((r) => r.agencyId)).toEqual(['X', 'Y', 'X']);
  });

  it('rotates fairly between equally qualified agents, deterministically per seed', () => {
    const pool = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].map((id) => agent({ agentId: id }));
    const firsts = new Set(Array.from({ length: 30 }, (_, i) => recommendAgents(pool, subject, { rotationSeed: `v${i}`, limit: 1 }).recommendations[0].agentId));
    expect(firsts.size).toBeGreaterThan(2);
    expect(recommendAgents(pool, subject, { rotationSeed: 'same' })).toEqual(recommendAgents(pool, subject, { rotationSeed: 'same' }));
  });

  it('a new agent with no history scores neutrally, not zero', () => {
    const { recommendations } = recommendAgents([agent({ agentId: 'new' })], subject, { rotationSeed: 's' });
    expect(recommendations[0].score).toBeGreaterThan(0.3);
  });

  it('consultation is offered only through approved participants', () => {
    const { recommendations } = recommendAgents([
      agent({ agentId: 'yes', participation: { status: 'approved', capacity: 5, openReferrals: 1 } }),
      agent({ agentId: 'no' }),
    ], subject, { rotationSeed: 's' });
    expect(Object.fromEntries(recommendations.map((r) => [r.agentId, r.consultationAvailable]))).toEqual({ yes: true, no: false });
  });
});

describe('canonical places', () => {
  it.each([
    ['Skopje', 'mk-skopje'], ['Скопје', 'mk-skopje'], ['Shkup', 'mk-skopje'],
    ['Ohrid', 'mk-ohrid'], ['Охрид', 'mk-ohrid'], ['Ohër', 'mk-ohrid'],
  ])('%s in North Macedonia is %s', (name, id) => expect(resolveCity(name, 'MK')?.id).toBe(id));

  it.each([['Tirana', 'al-tirana'], ['Tiranë', 'al-tirana']])('%s is %s', (n, id) => expect(resolveCity(n, 'AL')?.id).toBe(id));
  it.each([['Pristina'], ['Prishtinë'], ['Приштина']])('%s is Pristina', (n) => expect(resolveCity(n, 'XK')?.id).toBe('xk-pristina'));

  it('resolves country names in local scripts and does not match a city across borders', () => {
    expect(resolveCountryCode('Северна Македонија')).toBe('MK');
    expect(resolveCountryCode('Ελλάδα')).toBe('GR');
    expect(resolveCountryCode('Crna Gora')).toBe('ME');
    expect(resolveCity('Skopje', 'AL')).toBeNull();
  });
});

describe('backtesting', () => {
  const d = (s: string) => new Date(s);
  it('never lets future or same-property evidence into a test case', () => {
    const pool = [
      { propertyKey: 'p1', date: d('2025-01-01') },
      { propertyKey: 'p2', date: d('2026-06-01') },
      { propertyKey: 'test', date: d('2024-01-01') },
    ];
    expect(leakFreeEvidence(pool, { propertyKey: 'test', date: d('2026-01-01') }).map((p) => p.propertyKey)).toEqual(['p1']);
  });

  it('splits by time and dedupes resold properties', () => {
    const items = [{ propertyKey: 'a', date: d('2025-01-01') }, { propertyKey: 'a', date: d('2026-03-01') }, { propertyKey: 'b', date: d('2026-02-01') }];
    expect(dedupeByProperty(items)).toHaveLength(2);
    expect(timeSplit(items, d('2026-01-01')).test).toHaveLength(2);
  });

  it('computes error and coverage metrics; declined estimates count against availability only', () => {
    const m = computeMetrics([
      { propertyKey: '1', actualEur: 100_000, predictedEur: 105_000, lowEur: 95_000, highEur: 110_000, status: 'ASKING_PRICE_ESTIMATE', segments: { country: 'MK' } },
      { propertyKey: '2', actualEur: 100_000, predictedEur: 80_000, lowEur: 85_000, highEur: 95_000, status: 'ASKING_PRICE_ESTIMATE', segments: { country: 'MK' } },
      { propertyKey: '3', actualEur: 100_000, predictedEur: null, lowEur: null, highEur: null, status: 'INSUFFICIENT_DATA', segments: { country: 'MK' } },
    ]);
    expect(m).toMatchObject({ n: 3, available: 2, medianAbsPctError: 0.125, meanAbsErrorEur: 12_500, within5: 0.5, within20: 1, intervalCoverage: 0.5 });
    expect(m.insufficientRate).toBeCloseTo(1 / 3);
    expect(breakdown([], 'country')).toEqual({});
  });
});
