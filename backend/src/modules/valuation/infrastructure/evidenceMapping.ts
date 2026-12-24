/**
 * Listing and transaction documents → evidence records. Pure, so the meaning
 * of every stored field is tested in one place.
 *
 * Area: a listing's `sqft` field holds square metres (the name is historical;
 * every page prints it as m²). It is the listing's *largest* stated area, which
 * for a house or villa is often the plot. So houses use `buildingArea`/`netArea`
 * when given and are otherwise marked basis "unknown" (and not used), rather
 * than dividing a house price by its garden.
 *
 * Currency: listings carry no currency field; the platform stores and shows
 * every listing price in EUR. That is recorded as an assumption (lower data
 * quality); local-currency prices entered by mistake are caught by the
 * engine's price-per-m² plausibility bounds.
 */

import type { AreaBasis, EvidenceRecord, Known } from '../domain/evidence';
import { cityKey, type CountryCode } from '../../../shared/places/places';

export interface ListingDoc {
  _id: { toString(): string };
  propertyType: string;
  listingType?: string;
  status: string;
  price: number;
  isNegotiable?: boolean;
  title?: string;
  sqft?: number;
  netArea?: number;
  grossArea?: number;
  buildingArea?: number;
  landArea?: number;
  lat?: number;
  lng?: number;
  city?: string;
  beds?: number;
  floorNumber?: number;
  totalFloors?: number;
  yearBuilt?: number;
  condition?: string;
  hasElevator?: boolean;
  parking?: number;
  viewType?: string;
  createdByAgencyId?: { toString(): string };
  developmentId?: { toString(): string };
  source?: string;
  sourceListingId?: string;
  soldAt?: Date;
  updatedAt?: Date;
  createdAt?: Date;
}

const usable = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
const known = <T>(v: T | undefined | null): Known<T> => (v === undefined || v === null ? null : v);

export function listingArea(doc: ListingDoc): { areaSqm: number; basis: AreaBasis; landAreaSqm?: number } {
  switch (doc.propertyType) {
    case 'land':
      return usable(doc.landArea) ? { areaSqm: doc.landArea, basis: 'land' } : { areaSqm: doc.sqft ?? 0, basis: 'land' };
    case 'house':
    case 'villa':
    case 'luxury-villa': {
      const landAreaSqm = usable(doc.landArea) ? doc.landArea : undefined;
      if (usable(doc.buildingArea)) return { areaSqm: doc.buildingArea, basis: 'building', landAreaSqm };
      if (usable(doc.netArea)) return { areaSqm: doc.netArea, basis: 'internal', landAreaSqm };
      if (usable(doc.grossArea)) return { areaSqm: doc.grossArea, basis: 'gross', landAreaSqm };
      return { areaSqm: doc.sqft ?? 0, basis: 'unknown', landAreaSqm };
    }
    default:
      if (usable(doc.netArea)) return { areaSqm: doc.netArea, basis: 'internal' };
      if (usable(doc.grossArea)) return { areaSqm: doc.grossArea, basis: 'gross' };
      return { areaSqm: doc.sqft ?? 0, basis: 'total' };
  }
}

const TEST_TITLE = /\b(test|testing|dummy|lorem ipsum|do not buy)\b/i;

export function listingToEvidence(doc: ListingDoc, countryCode: CountryCode): EvidenceRecord {
  const area = listingArea(doc);
  const filled = [doc.yearBuilt, doc.floorNumber, doc.beds, doc.condition].filter((v) => v !== undefined && v !== null).length;
  const quality = (0.55 + 0.1 * filled) * (doc.source ? 0.9 : 1) * 0.95; // ×0.95: currency assumed EUR
  // A sold-marked listing is a historical *asking* price, never a transaction price.
  const historical = doc.status !== 'active';
  return {
    id: `listing:${doc._id.toString()}`,
    source: doc.source ? `import:${doc.source}` : 'balkanestate-listing',
    sourceId: doc._id.toString(),
    category: historical ? 'HISTORICAL_LISTING' : 'ACTIVE_LISTING',
    observedAt: (historical ? doc.soldAt : undefined) ?? doc.updatedAt ?? doc.createdAt ?? new Date(0),
    priceOriginalMinor: Math.round((doc.price ?? 0) * 100),
    currency: 'EUR',
    eurRate: 1,
    areaSqm: area.areaSqm,
    areaBasis: area.basis,
    landAreaSqm: area.landAreaSqm,
    lat: doc.lat,
    lng: doc.lng,
    locationPrecision: 'street',
    countryCode,
    cityId: cityKey(doc.city, countryCode),
    propertyType: doc.propertyType,
    listingType: doc.listingType === 'rent' ? 'rent' : 'sale',
    bedrooms: known(doc.beds),
    floor: known(doc.floorNumber),
    totalFloors: known(doc.totalFloors),
    yearBuilt: usable(doc.yearBuilt) ? doc.yearBuilt : null,
    condition: known(doc.condition),
    hasElevator: known(doc.hasElevator),
    // `parking` defaults to 0, so 0 cannot be told apart from "not stated".
    hasParking: usable(doc.parking) ? true : null,
    views: doc.viewType ? [doc.viewType] : null,
    agencyId: doc.createdByAgencyId?.toString(),
    developmentId: doc.developmentId?.toString(),
    verificationStatus: 'unverified',
    dataQuality: Math.min(1, quality),
    usagePermitted: true,
    negotiable: !!doc.isNegotiable,
    isTest: !!doc.title && TEST_TITLE.test(doc.title),
  };
}

export interface TransactionDoc {
  _id: { toString(): string };
  contributorUserId: { toString(): string };
  contributorAgencyId?: { toString(): string };
  propertyKey: string;
  cityId?: string;
  neighbourhood?: string;
  lat: number;
  lng: number;
  locationPrecision: string;
  propertyType: string;
  areaSqm: number;
  areaBasis: string;
  landAreaSqm?: number;
  bedrooms?: number;
  floor?: number;
  totalFloors?: number;
  yearBuilt?: number;
  condition?: string;
  hasElevator?: boolean;
  hasParking?: boolean;
  views?: string[];
  salePriceMinor: number;
  currency: string;
  eurRate: number;
  eurRateDate: Date;
  transactionDate: Date;
  category: EvidenceRecord['category'];
  anonymizedUsePermitted: boolean;
  createdAt: Date;
}

export function transactionToEvidence(doc: TransactionDoc, countryCode: CountryCode): EvidenceRecord {
  return {
    id: `tx:${doc._id.toString()}`,
    source: 'contributed-transaction',
    sourceId: doc.propertyKey,
    category: doc.category,
    observedAt: doc.createdAt,
    transactionDate: doc.transactionDate,
    priceOriginalMinor: doc.salePriceMinor,
    currency: doc.currency,
    eurRate: doc.eurRate,
    eurRateDate: doc.eurRateDate,
    areaSqm: doc.areaSqm,
    areaBasis: doc.areaBasis as AreaBasis,
    landAreaSqm: doc.landAreaSqm,
    lat: doc.lat,
    lng: doc.lng,
    locationPrecision: doc.locationPrecision as EvidenceRecord['locationPrecision'],
    countryCode,
    cityId: doc.cityId,
    neighbourhood: doc.neighbourhood,
    propertyType: doc.propertyType,
    listingType: 'sale',
    bedrooms: known(doc.bedrooms),
    floor: known(doc.floor),
    totalFloors: known(doc.totalFloors),
    yearBuilt: known(doc.yearBuilt),
    condition: known(doc.condition),
    hasElevator: known(doc.hasElevator),
    hasParking: known(doc.hasParking),
    views: doc.views ?? null,
    agencyId: doc.contributorAgencyId?.toString(),
    contributorId: doc.contributorUserId.toString(),
    verificationStatus: 'verified',
    dataQuality: 0.95,
    usagePermitted: doc.anonymizedUsePermitted,
    negotiable: false,
    isTest: false,
  };
}
