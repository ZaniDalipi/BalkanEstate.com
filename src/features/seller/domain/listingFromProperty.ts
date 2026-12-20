/**
 * Turning an existing listing back into form state: when the seller edits a
 * listing, or a new listing starts from an imported one.
 */
import type { Property } from '@/src/shared/types';
import { sanitizeFloorplanSpot } from '@/src/shared/utils/validation';
import { getFloorPlans } from '@/src/shared/utils/floorplans';
import { normalizeConstructionStatus } from '@/src/shared/property/construction';
import type { FloorPlanDraft, ImageData, ListingData } from './listingForm';
import { extraSpacesFrom } from './extraSpaces';
import { spaceFormItemsFrom } from './spaceItems';

/** Visit times a listing without its own starts from. */
const DEFAULT_VISIT_AVAILABILITY: ListingData['visitAvailability'] = {
    enabled: false,
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '18:00',
    slotDurationMinutes: 30,
    notes: '',
};

/** The form values for a listing, with the form's defaults where it has none. */
export const listingDataFromProperty = (seed: Property): ListingData => ({
    propertyId: seed.propertyId || '',
    title: seed.title || '',
    listingType: seed.listingType || 'sale',
    streetAddress: seed.address || '',
    price: seed.price,
    isNegotiable: seed.isNegotiable || false,
    bedrooms: seed.beds,
    bathrooms: seed.baths,
    livingRooms: seed.livingRooms,
    kitchens: seed.kitchens || 0,
    diningRooms: seed.diningRooms || 0,
    toilets: seed.toilets || 0,
    storageRooms: seed.storageRooms || 0,
    offices: seed.offices || 0,
    openPlanArea: seed.openPlanArea || 0,
    landArea: seed.landArea || 0,
    buildingArea: seed.buildingArea || 0,
    grossArea: seed.grossArea || 0,
    netArea: seed.netArea || 0,
    parkingType: seed.parkingType || 'garage',
    sq_meters: seed.sqft,
    year_built: seed.yearBuilt,
    constructionStatus: normalizeConstructionStatus(seed.constructionStatus),
    expected_completion_year: seed.expectedCompletionYear || 0,
    parking_spots: seed.parking,
    ...extraSpacesFrom(seed),
    spaceItems: spaceFormItemsFrom(seed),
    specialFeatures: seed.specialFeatures || [],
    materials: seed.materials || [],
    amenities: seed.amenities || [],
    description: seed.description || '',
    tourUrl: seed.tourUrl || '',
    virtualTour360Url: seed.virtualTour360Url || '',
    propertyType: seed.propertyType || 'house',
    floorNumber: seed.floorNumber || 0,
    totalFloors: seed.totalFloors || 0,
    image_tags: (seed.images || []).map((img, index) => ({
        index,
        tag: (typeof img === 'object' && img?.tag) || 'other',
    })),
    lat: seed.lat || 0,
    lng: seed.lng || 0,
    hasBalcony: seed.hasBalcony,
    hasGarden: seed.hasGarden,
    hasElevator: seed.hasElevator,
    hasSecurity: seed.hasSecurity,
    hasAirConditioning: seed.hasAirConditioning,
    hasPool: seed.hasPool,
    petsAllowed: seed.petsAllowed,
    // Advanced property features
    furnishing: seed.furnishing || 'any',
    heatingType: seed.heatingType || 'any',
    condition: seed.condition || 'any',
    viewType: seed.viewType || 'any',
    energyRating: seed.energyRating || 'any',
    orientation: seed.orientation || 'any',
    // Rental-specific fields
    rentPeriod: seed.rentPeriod || 'monthly',
    securityDeposit: seed.securityDeposit || 0,
    minimumLeaseDuration: seed.minimumLeaseDuration || 1,
    maximumLeaseDuration: seed.maximumLeaseDuration || 12,
    availableFrom: seed.availableFrom ? new Date(seed.availableFrom).toISOString().split('T')[0] : '',
    utilitiesIncluded: seed.utilitiesIncluded || false,
    internetIncluded: seed.internetIncluded || false,
    tenantRequirements: seed.tenantRequirements || [],
    maxOccupants: seed.maxOccupants || 1,
    // Daily rental fields (short-stay / luxury villa)
    checkInTime: seed.checkInTime || '14:00',
    checkOutTime: seed.checkOutTime || '11:00',
    cleaningFee: seed.cleaningFee || 0,
    cancellationPolicy: seed.cancellationPolicy || '',
    breakfastIncluded: seed.breakfastIncluded || false,
    towelsIncluded: seed.towelsIncluded || false,
    parkingIncluded: seed.parkingIncluded || false,
    visitAvailability: seed.visitAvailability || DEFAULT_VISIT_AVAILABILITY,
});

/**
 * The listing's photos as form images (already uploaded, so no file). Both
 * `{ url }` objects and plain URL strings occur; empty URLs are dropped.
 */
export const imagesFromProperty = (seed: Property): ImageData[] =>
    (seed.images || []).map(img => {
        // Older drafts stored the photo under `previewUrl`.
        const stored = img as { url?: string; previewUrl?: string } | string;
        const imageUrl = typeof stored === 'string' ? stored : (stored?.url || stored?.previewUrl || '');
        const floorplanSpot = typeof img === 'string' ? undefined : sanitizeFloorplanSpot(img?.floorplanSpot);
        return { file: null, previewUrl: imageUrl, ...(floorplanSpot ? { floorplanSpot } : {}) };
    }).filter(img => img.previewUrl);

/** The listing's floor plans, a blank label replaced by `defaultLabel(n)` (1-based). */
export const floorplansFromProperty = (seed: Property, defaultLabel: (n: number) => string): FloorPlanDraft[] =>
    getFloorPlans(seed).map((f, i) => ({
        file: null,
        previewUrl: f.url,
        label: f.label || defaultLabel(i + 1),
    }));
