import type { EvidenceRecord } from '../domain/evidence';
import type { Subject } from '../domain/subject';

export const NOW = new Date('2026-12-01T00:00:00Z');
const monthsAgo = (m: number) => new Date(NOW.getTime() - m * 30.44 * 86_400_000);

let seq = 0;
export function record(over: Partial<EvidenceRecord> & { eur?: number } = {}): EvidenceRecord {
  seq += 1;
  const { eur = 120_000, ...rest } = over;
  return {
    id: `r${String(seq).padStart(4, '0')}`,
    source: 'balkanestate-listing',
    category: 'ACTIVE_LISTING',
    observedAt: monthsAgo(2),
    priceOriginalMinor: Math.round(eur * 100),
    currency: 'EUR',
    eurRate: 1,
    areaSqm: 70,
    areaBasis: 'total',
    lat: 41.998,
    lng: 21.425,
    locationPrecision: 'exact',
    countryCode: 'MK',
    cityId: 'mk-skopje',
    propertyType: 'apartment',
    listingType: 'sale',
    bedrooms: 2,
    floor: 3,
    totalFloors: 6,
    yearBuilt: 2010,
    condition: 'good',
    hasElevator: true,
    hasParking: null,
    views: null,
    verificationStatus: 'unverified',
    dataQuality: 0.8,
    usagePermitted: true,
    negotiable: false,
    isTest: false,
    ...rest,
  };
}

export function subject(over: Partial<Subject> = {}): Subject {
  return {
    type: 'apartment',
    countryCode: 'MK',
    cityId: 'mk-skopje',
    lat: 41.998,
    lng: 21.425,
    locationPrecision: 'exact',
    areaSqm: 70,
    landAreaSqm: null,
    bedrooms: 2,
    bathrooms: 1,
    floor: 3,
    totalFloors: 6,
    yearBuilt: 2010,
    renovationYear: null,
    condition: 'good',
    hasElevator: true,
    hasParking: null,
    views: null,
    ...over,
  };
}

/** Spread `n` records around a point, each a few tens of metres apart. */
export function cluster(n: number, base: { lat: number; lng: number }, over: (i: number) => Partial<EvidenceRecord> & { eur?: number }): EvidenceRecord[] {
  return Array.from({ length: n }, (_, i) => record({ lat: base.lat + (i % 5) * 0.0004, lng: base.lng + Math.floor(i / 5) * 0.0004, floor: 1 + i, ...over(i) }));
}

export { monthsAgo };
