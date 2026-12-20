/**
 * The listing built from the form: the preview shown before publishing and
 * the listing sent to the server. Both carry the same fields taken from the
 * form; they differ in where photos, floor plans and the seller come from.
 */
import type { Property, PropertyImage, PropertyImageTag } from '@/src/shared/types';
import { UserRole } from '@/src/shared/types';
import type { ListingAuction } from '@/src/shared/types/property.types';
import { buildConstructionFields } from '@/src/shared/property/construction';
import { stripAttributesForType } from '@/src/shared/property/typeAttributes';
import { resolveTotalArea } from '@/src/shared/property/area';
import type { FloorPlanDraft, ImageData, ListingData } from './listingForm';
import { balconyFlag, extraSpacesFrom } from './extraSpaces';
import { spaceItemsPayload, spaceKindsForType } from './spaceItems';

/** The seller as the listing shows them. */
export interface ListingSeller {
    id: string;
    name: string;
    phone?: string;
    avatarUrl?: string;
    avatarOptions?: string;
    gender?: 'male' | 'female' | 'other';
}

/** Distances to nearby places, km; undefined when unknown. */
export interface ListingDistances {
    distanceToCenter?: number;
    distanceToSea?: number;
    distanceToSchool?: number;
    distanceToHospital?: number;
}

/**
 * The area fields as the form holds them, for `resolveTotalArea` to pick the
 * listing's total from. A 0 is spelled `undefined`: on this form an empty
 * box is stored as 0.
 */
export const areaFieldsOf = (listingData: ListingData) => ({
    propertyType: listingData.propertyType,
    sqft: Number(listingData.sq_meters) || undefined,
    grossArea: Number(listingData.grossArea) || undefined,
    netArea: Number(listingData.netArea) || undefined,
    buildingArea: Number(listingData.buildingArea) || undefined,
    landArea: Number(listingData.landArea) || undefined,
    openPlanArea: Number(listingData.openPlanArea) || undefined,
});

/** The photo's tag as the seller set it, `other` when none. */
export const imageTagAt = (listingData: ListingData, index: number): PropertyImageTag =>
    (listingData.image_tags.find(t => t.index === index)?.tag as PropertyImageTag) || 'other';

const spotOf = (img: ImageData) => (img.floorplanSpot ? { floorplanSpot: img.floorplanSpot } : {});

/** Not set ('any') is left out. */
const chosen = <T extends string>(value: T | 'any'): T | undefined => (value !== 'any' ? value as T : undefined);

/** Everything the preview and the sent listing both take straight from the form. */
const formFields = (listingData: ListingData) => ({
    propertyId: listingData.propertyId.trim() || undefined,
    listingType: listingData.listingType || 'sale',
    title: listingData.title.trim() || undefined,
    price: Number(listingData.price),
    isNegotiable: listingData.isNegotiable || undefined,
    address: listingData.streetAddress.trim(),
    beds: Number(listingData.bedrooms),
    baths: Number(listingData.bathrooms),
    livingRooms: Number(listingData.livingRooms),
    kitchens: Number(listingData.kitchens),
    diningRooms: Number(listingData.diningRooms),
    toilets: Number(listingData.toilets),
    storageRooms: Number(listingData.storageRooms),
    offices: Number(listingData.offices),
    openPlanArea: Number(listingData.openPlanArea),
    landArea: Number(listingData.landArea),
    buildingArea: Number(listingData.buildingArea),
    grossArea: Number(listingData.grossArea),
    netArea: Number(listingData.netArea),
    parkingType: listingData.parkingType,
    // A blank total-area box is backfilled from whichever breakdown the type
    // collects (gross/net, land/building, open-plan), so the preview and the
    // submitted listing never show "0 m²" next to a real number.
    sqft: resolveTotalArea(areaFieldsOf(listingData)),
    ...buildConstructionFields({
        constructionStatus: listingData.constructionStatus,
        expectedCompletionYear: listingData.expected_completion_year,
        yearBuilt: listingData.year_built,
    }),
    parking: Number(listingData.parking_spots),
    ...extraSpacesFrom(listingData),
    spaceItems: spaceItemsPayload(listingData, spaceKindsForType(listingData.propertyType)),
    description: listingData.description,
    specialFeatures: listingData.specialFeatures,
    materials: listingData.materials,
    amenities: listingData.amenities,
    tourUrl: listingData.tourUrl,
    virtualTour360Url: listingData.virtualTour360Url || undefined,
    hasVirtualTour360: !!listingData.virtualTour360Url,
    lat: listingData.lat,
    lng: listingData.lng,
    propertyType: listingData.propertyType,
    floorNumber: Number(listingData.floorNumber) || undefined,
    totalFloors: Number(listingData.totalFloors) || undefined,
    // Amenities - always send values (default to false if not set)
    hasBalcony: balconyFlag(listingData.hasBalcony, listingData),
    hasGarden: listingData.hasGarden ?? false,
    hasElevator: listingData.hasElevator ?? false,
    hasSecurity: listingData.hasSecurity ?? false,
    hasAirConditioning: listingData.hasAirConditioning ?? false,
    hasPool: listingData.hasPool ?? false,
    petsAllowed: listingData.petsAllowed ?? false,
    furnishing: chosen(listingData.furnishing),
    heatingType: chosen(listingData.heatingType),
    condition: chosen(listingData.condition),
    viewType: chosen(listingData.viewType),
    energyRating: chosen(listingData.energyRating),
    orientation: chosen(listingData.orientation),
    // Rental-specific fields (always included when listingType is 'rent')
    ...(listingData.listingType === 'rent' ? {
        rentPeriod: listingData.rentPeriod || 'monthly',
        securityDeposit: Number(listingData.securityDeposit) || 0,
        minimumLeaseDuration: Number(listingData.minimumLeaseDuration) || 1,
        maximumLeaseDuration: Number(listingData.maximumLeaseDuration) || 12,
        availableFrom: listingData.availableFrom ? new Date(listingData.availableFrom).getTime() : undefined,
        utilitiesIncluded: listingData.utilitiesIncluded ?? false,
        internetIncluded: listingData.internetIncluded ?? false,
        tenantRequirements: listingData.tenantRequirements || [],
        maxOccupants: Number(listingData.maxOccupants) || 1,
    } : {}),
    // Daily rental / luxury villa fields
    ...(listingData.propertyType === 'luxury-villa' && listingData.listingType === 'rent' ? {
        checkInTime: listingData.checkInTime || '14:00',
        checkOutTime: listingData.checkOutTime || '11:00',
        cleaningFee: Number(listingData.cleaningFee) || 0,
        cancellationPolicy: listingData.cancellationPolicy || undefined,
        breakfastIncluded: listingData.breakfastIncluded ?? false,
        towelsIncluded: listingData.towelsIncluded ?? false,
        parkingIncluded: listingData.parkingIncluded ?? false,
    } : {}),
    // Visit availability (for all listing types)
    ...(listingData.visitAvailability.enabled ? {
        visitAvailability: listingData.visitAvailability,
    } : {}),
});

const sellerOf = (role: UserRole, user: ListingSeller | null) => ({
    type: role === UserRole.AGENT ? 'agent' : 'private',
    name: user?.name || '',
    phone: user?.phone,
    avatarUrl: user?.avatarUrl,
    avatarOptions: user?.avatarOptions,
    gender: user?.gender,
});

/** Builds a preview Property object from form state (no API calls, no uploads). */
export function buildPreviewProperty(
    listingData: ListingData,
    images: ImageData[],
    floorplans: FloorPlanDraft[],
    selectedCountry: string,
    selectedCity: string,
    selectedRole: UserRole,
    currentUser: ListingSeller | null,
    propertyToEdit: Property | null,
    now: number = Date.now(),
): Property {
    return {
        ...formFields(listingData),
        id: propertyToEdit?.id || `preview-${now}`,
        sellerId: currentUser?.id || '',
        status: propertyToEdit?.status || 'active',
        city: selectedCity,
        country: selectedCountry,
        // No stock photo stand-in: persisting one would make a listing without
        // photos indistinguishable from one that has them. The UI has its own
        // placeholder for the empty case.
        imageUrl: images.length > 0 ? images[0].previewUrl : '',
        images: images.map((img, index) => ({ url: img.previewUrl, tag: imageTagAt(listingData, index), ...spotOf(img) })),
        seller: sellerOf(selectedRole, currentUser),
        floorplanUrl: floorplans[0]?.previewUrl || undefined,
        floorplans: floorplans.map(f => ({ url: f.previewUrl, label: f.label })),
        createdAt: propertyToEdit?.createdAt || now,
        lastRenewed: now,
        views: propertyToEdit?.views || 0,
        saves: propertyToEdit?.saves || 0,
        inquiries: propertyToEdit?.inquiries || 0,
        createdAsRole: selectedRole,
    } as Property;
}

/**
 * The photos as they are sent: each new photo (one with a file) takes the next
 * uploaded URL, in order; photos already online keep theirs.
 */
export const listingImageUrls = (
    listingData: ListingData,
    images: ImageData[],
    uploaded: readonly { url: string; publicId?: string }[],
): PropertyImage[] => {
    let next = 0;
    return images.map((img, index) => {
        const tag = imageTagAt(listingData, index);
        if (img.file === null) return { url: img.previewUrl, tag, ...spotOf(img) };
        const sent = uploaded[next++];
        return { url: sent.url, publicId: sent.publicId, tag, ...spotOf(img) };
    });
};

/**
 * The floor plans as they are sent: new ones take the next uploaded URL, a
 * blank label becomes `defaultLabel(n)`, and a blob: preview that never
 * uploaded is dropped.
 */
export const listingFloorplanLevels = (
    floorplans: FloorPlanDraft[],
    uploaded: readonly { url: string }[],
    defaultLabel: (n: number) => string,
): { url: string; label: string }[] => {
    let next = 0;
    return floorplans
        .map((f, i) => ({
            url: f.file ? uploaded[next++]?.url ?? '' : f.previewUrl,
            label: f.label.trim() || defaultLabel(i + 1),
        }))
        .filter(f => f.url && !f.url.startsWith('blob:'));
};

/** What the sent listing needs besides the form. */
export interface ListingPayloadInput<OpenHouse> {
    listingData: ListingData;
    imageUrls: PropertyImage[];
    floorplans: { url: string; label: string }[];
    distances: ListingDistances;
    selectedCountry: string;
    selectedCity: string;
    selectedRole: UserRole;
    seller: ListingSeller;
    propertyToEdit: Property | null;
    /** Only sent with a new listing. */
    openHouses: OpenHouse[];
    /** Set, removed (null) or left alone (undefined). */
    auction: ListingAuction | null | undefined;
    now: number;
}

/**
 * The listing sent to the server. The seller's answers to a previous type's
 * questions do not travel with a listing that has since been re-typed: the
 * payload is filtered by the same table the server filters by, so the two
 * sides cannot disagree about what a parking space carries.
 */
export const buildListingPayload = <OpenHouse>(input: ListingPayloadInput<OpenHouse>): Property => {
    const { listingData, imageUrls, floorplans, distances, propertyToEdit, seller, now } = input;
    return stripAttributesForType(listingData.propertyType, {
        ...formFields(listingData),
        id: propertyToEdit ? propertyToEdit.id : `prop-${now}`,
        sellerId: seller.id,
        status: propertyToEdit ? propertyToEdit.status : 'active',
        city: input.selectedCity,
        country: input.selectedCountry,
        imageUrl: imageUrls.length > 0 ? imageUrls[0].url : '',
        images: imageUrls,
        seller: sellerOf(input.selectedRole, seller),
        floorplanUrl: floorplans[0]?.url,
        floorplans,
        createdAt: propertyToEdit ? propertyToEdit.createdAt : now,
        lastRenewed: now,
        views: propertyToEdit?.views || 0,
        saves: propertyToEdit?.saves || 0,
        inquiries: propertyToEdit?.inquiries || 0,
        // Dual-role system: Pass the selected role to backend
        createdAsRole: input.selectedRole,
        distanceToCenter: distances.distanceToCenter,
        distanceToSea: distances.distanceToSea,
        distanceToSchool: distances.distanceToSchool,
        distanceToHospital: distances.distanceToHospital,
        ...(!propertyToEdit && input.openHouses.length > 0 ? { openHouses: input.openHouses } : {}),
        ...(input.auction !== undefined ? { auction: input.auction } : {}),
    }) as Property;
};
