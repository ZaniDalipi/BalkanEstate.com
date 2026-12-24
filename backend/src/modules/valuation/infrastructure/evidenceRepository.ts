/** The only reader of listings and transactions for valuation evidence. */

import { Property } from '../../properties/models';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import type { EvidenceRecord } from '../domain/evidence';
import { citySpellings, countrySpellings, type CountryCode } from '../../../shared/places/places';
import MarketTransaction from './models/MarketTransaction';
import { listingToEvidence, transactionToEvidence, type ListingDoc, type TransactionDoc } from './evidenceMapping';

export interface EvidenceQuery {
  countryCode: CountryCode;
  cityId?: string;
  cityName?: string;
  lat?: number;
  lng?: number;
  radiusM: number;
  propertyTypes: readonly string[];
}

const MAX_CANDIDATES = 2_500;

export function boundingBox(lat: number, lng: number, radiusM: number) {
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  return { lat: { $gte: lat - dLat, $lte: lat + dLat }, lng: { $gte: lng - dLng, $lte: lng + dLng } };
}

const anyOf = (names: string[]) => ({ $in: names.map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i')) });

export async function findEvidence(q: EvidenceQuery): Promise<EvidenceRecord[]> {
  const spellings = q.cityId ? citySpellings(q.cityId) : [];
  const cityNames = spellings.length > 0 ? spellings : q.cityName ? [q.cityName] : [];
  const where = q.lat !== undefined && q.lng !== undefined
    ? { $or: [boundingBox(q.lat, q.lng, q.radiusM), ...(cityNames.length ? [{ city: anyOf(cityNames) }] : [])] }
    : cityNames.length ? { city: anyOf(cityNames) } : null;
  if (!where) return [];

  const listings = await Property.find({
    ...where,
    country: anyOf(countrySpellings(q.countryCode)),
    listingType: 'sale',
    status: { $in: ['active', 'sold', 'pending'] },
    propertyType: { $in: q.propertyTypes },
  })
    .select('propertyType listingType status price isNegotiable title sqft netArea grossArea buildingArea landArea lat lng city beds floorNumber totalFloors yearBuilt condition hasElevator parking viewType createdByAgencyId developmentId source sourceListingId soldAt updatedAt createdAt')
    .limit(MAX_CANDIDATES)
    .lean<ListingDoc[]>();

  const txWhere = q.lat !== undefined && q.lng !== undefined ? boundingBox(q.lat, q.lng, q.radiusM) : q.cityId ? { cityId: q.cityId } : null;
  const transactions = txWhere
    ? await MarketTransaction.find({ ...txWhere, countryCode: q.countryCode, status: 'verified', anonymizedUsePermitted: true, propertyType: { $in: q.propertyTypes } })
      .limit(MAX_CANDIDATES)
      .lean<TransactionDoc[]>()
    : [];

  return [
    ...listings.map((d) => listingToEvidence(d, q.countryCode)),
    ...transactions.map((d) => transactionToEvidence(d, q.countryCode)),
  ];
}
