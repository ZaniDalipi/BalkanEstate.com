import type { Property } from '@/src/shared/types';
import { buildConstructionFields } from '@/src/shared/property/construction';
import { copyTypeAttributes } from '@/src/shared/property/typeAttributes';
import { resolveTotalArea } from '@/src/shared/property/area';
import type { DateLike, PropertyRecord } from './propertyRecord';

/** Epoch ms of a date the API always sends; NaN when it is missing, as `new Date(undefined)` gives. */
const toTime = (value: DateLike | undefined): number => (value === undefined ? NaN : new Date(value).getTime());

/**
 * A listing from the API, as the client uses it: ids as strings, dates as epoch ms, some
 * defaults filled in. The API always sends the fields `Property` requires; a partial row
 * (a draft preview, a market row) yields a `Property` with only what it had, as before.
 */
export function transformBackendProperty(record: PropertyRecord): Property {
  const seller = record.sellerId || {};
  const sellerId = typeof seller === 'object' ? (seller.id || seller._id || '') : seller;

  const property: Omit<Property, 'id'> & { id?: string } = {
    id: record.id || record._id,
    sellerId: String(sellerId),
    status: record.status,
    title: record.title,
    soldAt: record.soldAt ? new Date(record.soldAt).getTime() : undefined,
    price: record.price,
    originalPrice: record.originalPrice,
    priceReducedAt: record.priceReducedAt ? new Date(record.priceReducedAt).getTime() : undefined,
    isNegotiable: record.isNegotiable,
    address: record.address,
    city: record.city,
    country: record.country,
    ...(record.nextOpenHouse ? { nextOpenHouse: record.nextOpenHouse } : {}),
    ...(record.auction ? { auction: record.auction } : {}),
    // Room counts, open-plan area, parking and floors, read from the type
    // table so a newly added attribute cannot be dropped here.
    ...copyTypeAttributes(record as Record<string, unknown>),
    // A record whose total-area box was left empty while its gross/net,
    // land/building or open-plan area was filled in is backfilled from that
    // breakdown, so the page never shows "0 m²" next to a real measurement.
    sqft: resolveTotalArea(record),
    // Ingestion boundary: a status the client does not know becomes 'ready',
    // and an unusable completion year is dropped rather than carried into the
    // UI as a promise nobody can render.
    ...buildConstructionFields({
      constructionStatus: record.constructionStatus,
      expectedCompletionYear: record.expectedCompletionYear,
      yearBuilt: record.yearBuilt,
    }),
    description: record.description,
    specialFeatures: record.specialFeatures || [],
    materials: record.materials || [],
    amenities: record.amenities || [],
    tourUrl: record.tourUrl,
    virtualTour360Url: record.virtualTour360Url,
    hasVirtualTour360: record.hasVirtualTour360 || false,
    videoUrl: record.videoUrl,
    generatedVideoUrl: record.generatedVideoUrl,
    hasGeneratedVideo: record.hasGeneratedVideo || false,
    imageUrl: record.imageUrl,
    images: record.images || [],
    lat: record.lat,
    lng: record.lng,
    seller: {
      type: record.createdAsRole === 'agent' ? 'agent' : 'private',
      name: typeof seller === 'object' ? seller.name : '',
      phone: typeof seller === 'object' ? seller.phone : '',
      avatarUrl: typeof seller === 'object' ? seller.avatarUrl : undefined,
      avatarOptions: typeof seller === 'object' ? seller.avatarOptions : undefined,
      gender: typeof seller === 'object' ? seller.gender : undefined,
      agencyName: typeof seller === 'object' ? seller.agencyName : undefined,
      agencyLogo: typeof seller === 'object' ? seller.agencyLogo : undefined,
      agencyId: typeof seller === 'object' ? seller.agencyId : undefined,
      agentId: typeof seller === 'object' ? seller.agentId : undefined,
    },
    propertyId: record.propertyId,
    propertyType: record.propertyType,
    floorplanUrl: record.floorplanUrl,
    createdAt: toTime(record.createdAt),
    lastRenewed: toTime(record.lastRenewed),
    views: record.views || 0,
    saves: record.saves || 0,
    inquiries: record.inquiries || 0,
    createdAsRole: record.createdAsRole as Property['createdAsRole'],
    listingType: record.listingType || 'sale',
    rentPeriod: record.rentPeriod,
    securityDeposit: record.securityDeposit,
    minimumLeaseDuration: record.minimumLeaseDuration,
    maximumLeaseDuration: record.maximumLeaseDuration,
    availableFrom: record.availableFrom ? new Date(record.availableFrom).getTime() : undefined,
    utilitiesIncluded: record.utilitiesIncluded,
    internetIncluded: record.internetIncluded,
    tenantRequirements: record.tenantRequirements,
    maxOccupants: record.maxOccupants,
    rentedAt: record.rentedAt ? new Date(record.rentedAt).getTime() : undefined,
    rentedUntil: record.rentedUntil ? new Date(record.rentedUntil).getTime() : undefined,
    furnishing: record.furnishing,
    heatingType: record.heatingType,
    condition: record.condition,
    viewType: record.viewType,
    energyRating: record.energyRating,
    hasBalcony: record.hasBalcony,
    hasGarden: record.hasGarden,
    hasElevator: record.hasElevator,
    hasSecurity: record.hasSecurity,
    hasAirConditioning: record.hasAirConditioning,
    hasPool: record.hasPool,
    petsAllowed: record.petsAllowed,
    distanceToCenter: record.distanceToCenter,
    distanceToSea: record.distanceToSea,
    distanceToSchool: record.distanceToSchool,
    distanceToHospital: record.distanceToHospital,
    isPromoted: record.isPromoted || false,
    promotionTier: record.promotionTier,
    promotionStartDate: record.promotionStartDate
      ? new Date(record.promotionStartDate).getTime()
      : undefined,
    promotionEndDate: record.promotionEndDate
      ? new Date(record.promotionEndDate).getTime()
      : undefined,
    hasUrgentBadge: record.hasUrgentBadge || false,
    orientation: record.orientation,
    visitAvailability: record.visitAvailability,
    // Luxury-villa daily-rental fields
    checkInTime: record.checkInTime,
    checkOutTime: record.checkOutTime,
    cleaningFee: record.cleaningFee,
    cancellationPolicy: record.cancellationPolicy,
    breakfastIncluded: record.breakfastIncluded,
    towelsIncluded: record.towelsIncluded,
    parkingIncluded: record.parkingIncluded,
    source: record.source,
    sourceUrl: record.sourceUrl,
    sourceFetchedAt: record.sourceFetchedAt ? new Date(record.sourceFetchedAt).getTime() : undefined,
  };
  return property as Property;
}
