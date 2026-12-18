/** API contract of /api/valuations/v2 (mirrors backend/src/modules/valuation). */

export const SUBJECT_TYPES = [
  'apartment', 'house', 'villa', 'luxury-villa', 'residential-land', 'agricultural-land',
  'commercial', 'office', 'retail', 'warehouse',
] as const;
export type SubjectType = (typeof SUBJECT_TYPES)[number];

export type ValuationStatus =
  | 'TRANSACTION_BASED_ESTIMATE'
  | 'ASKING_PRICE_ESTIMATE'
  | 'LIMITED_MARKET_EVIDENCE'
  | 'INSUFFICIENT_DATA'
  | 'UNSUPPORTED_PROPERTY_TYPE';

export type EvidenceCategory =
  | 'VERIFIED_TRANSACTION' | 'AUTHORIZED_TRANSACTION' | 'AGENCY_CONFIRMED_TRANSACTION'
  | 'ACTIVE_LISTING' | 'HISTORICAL_LISTING' | 'OFFICIAL_MARKET_INDEX' | 'REGIONAL_REFERENCE';

export type EvidenceQuality = 'strong' | 'moderate' | 'limited' | 'insufficient';
export type LocationPrecision = 'exact' | 'street' | 'neighbourhood' | 'city';

export interface ComparableV2 {
  id: string;
  category: EvidenceCategory;
  propertyType: string;
  priceEur: number;
  areaSqm: number;
  ppsqm: number;
  adjustedPpsqm: number;
  weight: number;
  distanceM: number | null;
  observedAt: string;
  transactionDate?: string;
  bedrooms: number | null;
  yearBuilt: number | null;
  approxLat: number;
  approxLng: number;
  flags: string[];
}

export interface ValuationV2 {
  id: string;
  createdAt: string;
  address?: string;
  countryCode: string;
  cityName?: string;
  lat?: number;
  lng?: number;
  locationPrecision: LocationPrecision;
  subjectType: SubjectType;
  areaSqm: number;
  input: Record<string, unknown>;
  sellingIntent?: string;
  status: ValuationStatus;
  methodology: string | null;
  unsupportedReason?: string;
  modelVersion: string;
  calculatedAt: string;
  estimate: { value: number | null; low: number; high: number; ppsqm: number; rangeKind: 'comparable_dispersion' } | null;
  evidence: {
    quality: EvidenceQuality;
    score: number;
    independentCount: number;
    effectiveSampleSize: number;
    transactionShare: number;
    dominantCategory: EvidenceCategory | null;
    searchRadiusM: number | null;
    ringReached: string | null;
    dispersion: number | null;
    newestObservation: string | null;
    oldestObservation: string | null;
    medianAgeMonths: number | null;
  };
  comparables: ComparableV2[];
  adjustments: { feature: string; effectPct: number; nWith: number; nWithout: number }[];
  factors: { positive: { code: string; effectPct: number }[]; negative: { code: string; effectPct: number }[] };
  context: { medianComparableArea: number | null; medianComparableYear: number | null };
  limitations: string[];
  missingInformation: string[];
}

export interface MarketFlags {
  countryCode: string;
  valuationV2: boolean;
  agentMatching: boolean;
  sellerReferrals: boolean;
  referralBilling: boolean;
}

export interface ValuationConfig {
  markets: MarketFlags[];
  consentVersion: string;
}

export type ReasonCode =
  | { code: 'SIMILAR_LISTINGS_NEARBY'; count: number }
  | { code: 'VERIFIED_SALES_NEARBY'; count: number }
  | { code: 'SERVES_AREA' }
  | { code: 'OFFICE_NEARBY'; distanceKm: number }
  | { code: 'SPEAKS_LANGUAGE'; language: string };

export interface AgentRecommendation {
  agentId: string;
  agencyId: string | null;
  name: string;
  agencyName: string | null;
  photoUrl: string | null;
  verified: boolean;
  officeDistanceKm: number | null;
  similarListingsNearby: number;
  languages: string[];
  reviewAverage: number | null;
  reviewCount: number;
  reasons: ReasonCode[];
  consultationAvailable: boolean;
}

export interface AgentRecommendations {
  recommendations: AgentRecommendation[];
  sponsored: AgentRecommendation[];
  consultationEnabled: boolean;
}

export interface TrendSeries {
  basis: 'asking_prices';
  points: { period: string; medianPricePerSqm: number; sampleCount: number }[];
}
