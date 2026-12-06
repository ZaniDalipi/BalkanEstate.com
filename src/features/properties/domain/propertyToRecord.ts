import type { Property } from '@/src/shared/types';
import { buildConstructionFields } from '@/src/shared/property/construction';
import { copyTypeAttributes } from '@/src/shared/property/typeAttributes';
import { resolveTotalArea } from '@/src/shared/property/area';
import type { PropertyPayload } from './propertyRecord';

/** The body that creates or updates a listing. */
export function transformToBackendProperty(frontendProp: Property): PropertyPayload {
  const result: PropertyPayload = {
    status: frontendProp.status,
    title: frontendProp.title,
    // Both are sent by services/apiService.ts's transformer; without them here
    // the "By Negotiation" price label and the seller's own reference ID are
    // silently lost on whichever path uses this module.
    propertyId: frontendProp.propertyId,
    isNegotiable: frontendProp.isNegotiable,
    price: frontendProp.price,
    address: frontendProp.address,
    city: frontendProp.city,
    country: frontendProp.country,
    ...copyTypeAttributes(frontendProp as unknown as Record<string, unknown>),
    sqft: resolveTotalArea(frontendProp as unknown as Record<string, unknown>),
    ...buildConstructionFields({
      constructionStatus: frontendProp.constructionStatus,
      expectedCompletionYear: frontendProp.expectedCompletionYear,
      yearBuilt: frontendProp.yearBuilt,
    }),
    description: frontendProp.description,
    specialFeatures: frontendProp.specialFeatures,
    materials: frontendProp.materials,
    amenities: frontendProp.amenities,
    imageUrl: frontendProp.imageUrl,
    images: frontendProp.images,
    lat: frontendProp.lat,
    lng: frontendProp.lng,
    propertyType: frontendProp.propertyType,
    createdAsRole: frontendProp.createdAsRole,
    listingType: frontendProp.listingType || 'sale',
    // Always include boolean amenities (default to false if undefined)
    hasBalcony: frontendProp.hasBalcony ?? false,
    hasGarden: frontendProp.hasGarden ?? false,
    hasElevator: frontendProp.hasElevator ?? false,
    hasSecurity: frontendProp.hasSecurity ?? false,
    hasAirConditioning: frontendProp.hasAirConditioning ?? false,
    hasPool: frontendProp.hasPool ?? false,
    petsAllowed: frontendProp.petsAllowed ?? false,
    // Always include virtual tour flag
    hasVirtualTour360: frontendProp.hasVirtualTour360 ?? false,
  };

  // Rental-specific fields - always include all fields for rent listings
  if (frontendProp.listingType === 'rent') {
    result.rentPeriod = frontendProp.rentPeriod || 'monthly';
    result.securityDeposit = frontendProp.securityDeposit ?? 0;
    result.minimumLeaseDuration = frontendProp.minimumLeaseDuration ?? 1;
    result.maximumLeaseDuration = frontendProp.maximumLeaseDuration ?? 12;
    result.utilitiesIncluded = frontendProp.utilitiesIncluded ?? false;
    result.internetIncluded = frontendProp.internetIncluded ?? false;
    result.tenantRequirements = frontendProp.tenantRequirements || [];
    result.maxOccupants = frontendProp.maxOccupants ?? 1;
    if (frontendProp.availableFrom) {
      result.availableFrom = new Date(frontendProp.availableFrom).toISOString();
    }
  }

  // Luxury-villa daily-rental fields (kept in sync with services/apiService.ts)
  if (frontendProp.propertyType === 'luxury-villa' && frontendProp.listingType === 'rent') {
    result.checkInTime = frontendProp.checkInTime || '14:00';
    result.checkOutTime = frontendProp.checkOutTime || '11:00';
    result.cleaningFee = Number(frontendProp.cleaningFee) || 0;
    result.breakfastIncluded = frontendProp.breakfastIncluded ?? false;
    result.towelsIncluded = frontendProp.towelsIncluded ?? false;
    result.parkingIncluded = frontendProp.parkingIncluded ?? false;
    if (frontendProp.cancellationPolicy) {
      result.cancellationPolicy = frontendProp.cancellationPolicy;
    }
  }

  // URL fields
  if (frontendProp.tourUrl) result.tourUrl = frontendProp.tourUrl;
  if (frontendProp.virtualTour360Url) {
    result.virtualTour360Url = frontendProp.virtualTour360Url;
    result.hasVirtualTour360 = true;
  }
  if (frontendProp.videoUrl) result.videoUrl = frontendProp.videoUrl;
  if (frontendProp.floorplanUrl) result.floorplanUrl = frontendProp.floorplanUrl;

  // Floor info is carried by `copyTypeAttributes` above, which keeps a ground
  // floor's honest 0 rather than dropping it as this block used to.

  // Advanced property features
  if (frontendProp.furnishing && frontendProp.furnishing !== 'any') {
    result.furnishing = frontendProp.furnishing;
  }
  if (frontendProp.heatingType && frontendProp.heatingType !== 'any') {
    result.heatingType = frontendProp.heatingType;
  }
  if (frontendProp.condition && frontendProp.condition !== 'any') {
    result.condition = frontendProp.condition;
  }
  if (frontendProp.viewType && frontendProp.viewType !== 'any') {
    result.viewType = frontendProp.viewType;
  }
  if (frontendProp.energyRating && frontendProp.energyRating !== 'any') {
    result.energyRating = frontendProp.energyRating;
  }
  if (frontendProp.orientation && frontendProp.orientation !== 'any') {
    result.orientation = frontendProp.orientation;
  }
  if (frontendProp.visitAvailability) {
    result.visitAvailability = frontendProp.visitAvailability;
  }
  // Optional open houses picked when creating the listing
  if (frontendProp.openHouses && frontendProp.openHouses.length > 0) {
    result.openHouses = frontendProp.openHouses;
  }
  // Optional auction: an object sets it, null removes it, absent leaves it.
  if (frontendProp.auction !== undefined) {
    result.auction = frontendProp.auction;
  }

  // Distance fields
  if (frontendProp.distanceToCenter !== undefined)
    result.distanceToCenter = frontendProp.distanceToCenter;
  if (frontendProp.distanceToSea !== undefined) result.distanceToSea = frontendProp.distanceToSea;
  if (frontendProp.distanceToSchool !== undefined)
    result.distanceToSchool = frontendProp.distanceToSchool;
  if (frontendProp.distanceToHospital !== undefined)
    result.distanceToHospital = frontendProp.distanceToHospital;

  return result;
}
