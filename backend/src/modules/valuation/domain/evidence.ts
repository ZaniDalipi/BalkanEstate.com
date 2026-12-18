/**
 * Evidence records: one shape for every observation the engine may use,
 * whatever it came from (a verified sale, a live listing, an index).
 *
 * The category says what a price *proves*. Only the first three are final
 * transaction prices; a listing marked sold is still an asking price, because
 * the platform never saw what was actually paid.
 */

export const EVIDENCE_CATEGORIES = [
  'VERIFIED_TRANSACTION',
  'AUTHORIZED_TRANSACTION',
  'AGENCY_CONFIRMED_TRANSACTION',
  'ACTIVE_LISTING',
  'HISTORICAL_LISTING',
  'OFFICIAL_MARKET_INDEX',
  'REGIONAL_REFERENCE',
] as const;
export type EvidenceCategory = (typeof EVIDENCE_CATEGORIES)[number];

const TRANSACTION_CATEGORIES: ReadonlySet<EvidenceCategory> = new Set([
  'VERIFIED_TRANSACTION',
  'AUTHORIZED_TRANSACTION',
  'AGENCY_CONFIRMED_TRANSACTION',
]);

export const isTransactionEvidence = (category: EvidenceCategory): boolean =>
  TRANSACTION_CATEGORIES.has(category);

/** How much a category's price can be trusted, before record-level quality. */
export const CATEGORY_RELIABILITY: Record<EvidenceCategory, number> = {
  VERIFIED_TRANSACTION: 1,
  AUTHORIZED_TRANSACTION: 0.9,
  AGENCY_CONFIRMED_TRANSACTION: 0.8,
  ACTIVE_LISTING: 0.6,
  HISTORICAL_LISTING: 0.5,
  OFFICIAL_MARKET_INDEX: 0.4,
  REGIONAL_REFERENCE: 0.25,
};

export type AreaBasis = 'internal' | 'gross' | 'building' | 'land' | 'total' | 'unknown';
export type LocationPrecision = 'exact' | 'street' | 'neighbourhood' | 'city' | 'unknown';

/** Tri-state: `null` means "not known", never "absent". */
export type Known<T> = T | null;

export interface EvidenceRecord {
  id: string;
  source: string;
  sourceId?: string;
  category: EvidenceCategory;
  observedAt: Date;
  transactionDate?: Date;
  /** Price as recorded, in minor units of `currency`. */
  priceOriginalMinor: number;
  currency: string;
  /** EUR per 1 unit of `currency` and the date the rate applies to. */
  eurRate: Known<number>;
  eurRateDate?: Date;
  areaSqm: number;
  areaBasis: AreaBasis;
  landAreaSqm?: number;
  lat?: number;
  lng?: number;
  locationPrecision: LocationPrecision;
  countryCode: string;
  cityId?: string;
  neighbourhood?: string;
  buildingId?: string;
  propertyType: string;
  listingType: 'sale' | 'rent';
  bedrooms: Known<number>;
  floor: Known<number>;
  totalFloors: Known<number>;
  yearBuilt: Known<number>;
  condition: Known<string>;
  hasElevator: Known<boolean>;
  hasParking: Known<boolean>;
  views: Known<string[]>;
  agencyId?: string;
  developmentId?: string;
  contributorId?: string;
  verificationStatus: 'verified' | 'agency_confirmed' | 'unverified';
  /** 0..1, record-level completeness and plausibility. */
  dataQuality: number;
  usagePermitted: boolean;
  negotiable: boolean;
  isTest: boolean;
}

/** EUR value of a record, or null when it cannot be converted. */
export function priceEur(record: Pick<EvidenceRecord, 'priceOriginalMinor' | 'eurRate'>): number | null {
  if (record.eurRate === null || !(record.eurRate > 0)) return null;
  return (record.priceOriginalMinor / 100) * record.eurRate;
}
