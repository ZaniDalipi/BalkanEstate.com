import { TYPE_ATTRIBUTES } from '../../../shared/listing/typeAttributes';

/**
 * Single source of truth for the client-settable property fields.
 *
 * `createProperty` accepts all of them; `updateProperty` accepts the same set
 * minus IMMUTABLE_PROPERTY_FIELDS. Previously the two lists were maintained
 * by hand and had drifted, so fields present only on create (videoUrl,
 * imagePublicId, floorplanPublicId, originalPrice, priceIntervals) were
 * write-once — a PUT would 200 having silently ignored them.
 *
 * Note: anything NOT listed here can never be set by a client. That is what
 * keeps villaApprovalStatus server-controlled (no self-approval).
 */
export const ALLOWED_PROPERTY_FIELDS = [
  // Everything a type is described by — room counts, open-plan area, parking,
  // floors — read from the table rather than restated. Restating it is how
  // 'openPlanArea' and 'parkingType' came to be missing here: the form asked a
  // shop for its offices and open-plan area, and this list threw both away
  // before the write, so the listing showed zeroes it had never been given.
  ...TYPE_ATTRIBUTES,
  'propertyId', 'listingType', 'title', 'status', 'price', 'isNegotiable', 'originalPrice', 'priceIntervals',
  'address', 'city', 'country',
  'sqft', 'yearBuilt', 'constructionStatus', 'expectedCompletionYear',
  'description', 'specialFeatures', 'materials',
  'tourUrl', 'virtualTour360Url', 'hasVirtualTour360', 'videoUrl',
  'imageUrl', 'imagePublicId', 'images',
  'lat', 'lng',
  'propertyType', 'floorplanUrl', 'floorplanPublicId', 'floorplans',
  'amenities', 'hasBalcony', 'hasGarden', 'hasElevator', 'hasSecurity',
  'hasAirConditioning', 'hasPool', 'petsAllowed',
  'distanceToCenter', 'distanceToSea', 'distanceToSchool', 'distanceToHospital',
  'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation',
  // Rental-specific fields
  'rentPeriod', 'securityDeposit', 'minimumLeaseDuration', 'maximumLeaseDuration',
  'availableFrom', 'utilitiesIncluded', 'internetIncluded',
  'tenantRequirements', 'maxOccupants',
  // Daily rental / luxury villa fields
  'checkInTime', 'checkOutTime', 'cleaningFee', 'cancellationPolicy',
  'breakfastIncluded', 'towelsIncluded', 'parkingIncluded',
  'visitAvailability',
] as const;

/** Fields locked after creation (ownership/role provenance + sale-vs-rent market). */
export const IMMUTABLE_PROPERTY_FIELDS = [
  'createdAsRole',
  'listingType',
  'sellerId',
  'createdByName',
  'createdByEmail',
  'createdByAgencyName',
  'createdByAgencyId',
  'createdByLicenseNumber',
] as const;

/** Fields a client may change on an existing property. */
export const ALLOWED_UPDATE_FIELDS = ALLOWED_PROPERTY_FIELDS.filter(
  (field) => !(IMMUTABLE_PROPERTY_FIELDS as readonly string[]).includes(field)
);
