/**
 * The create-listing form's data and rules: the form state shape, its initial
 * values and the field checks run before a listing is published. Pure: no
 * React, no requests.
 */
import type { PropertyImageTag, FurnishingStatus, HeatingType, PropertyCondition, ViewType, EnergyRating, Orientation, ListingType, RentPeriod, VisitAvailability, FloorplanSpot } from '@/src/shared/types';
import type { ConstructionStatus } from '@/src/shared/property/construction';
import { PROPERTY_IMAGE_TAGS } from '@/src/shared/types/property.types';
import { validateConstruction, validateTypeAttributes } from '@/src/shared/utils/validation';
import type { ParkingType } from '@/src/shared/property/typeAttributes';
import { hasHabitableInterior } from '@/src/shared/constants/propertyTypes';

// --- Types ---

export type Step = 'init' | 'loading' | 'form' | 'preview' | 'floorplan' | 'payment' | 'success';

/**
 * How long the success celebration stays on screen before the seller is sent to
 * their dashboard. Shared so the countdown bar in ListingSuccessCelebration and
 * the redirect timer in useListingForm can never drift apart.
 */
export const SUCCESS_REDIRECT_MS = 4500;
export type Mode = 'ai' | 'manual';

export interface ListingData {
    propertyId: string;
    title: string;
    listingType: ListingType;
    streetAddress: string;
    price: number;
    isNegotiable: boolean;
    bedrooms: number;
    bathrooms: number;
    livingRooms: number;
    kitchens: number;
    diningRooms: number;
    toilets: number;
    storageRooms: number;
    offices: number;
    /** Commercial: how much of the area is open plan rather than cellular. */
    openPlanArea: number;
    /** Villa: the plot, and how much of it is built over. */
    landArea: number;
    buildingArea: number;
    /** Apartment: with and without its share of walls and common parts. */
    grossArea: number;
    netArea: number;
    /** Parking: how the space is arranged. */
    parkingType: ParkingType;
    sq_meters: number;
    year_built: number;
    /** 'under-construction' swaps the year-built field for a completion year. */
    constructionStatus: ConstructionStatus;
    /** 0 = not chosen yet; only read when under construction. */
    expected_completion_year: number;
    parking_spots: number;
    specialFeatures: string[];
    materials: string[];
    amenities: string[];
    description: string;
    image_tags: { index: number; tag: string; }[];
    tourUrl: string; // URL for video (YouTube, TikTok, Instagram, Vimeo, Facebook)
    virtualTour360Url: string; // URL for 360 virtual tour (Matterport, Kuula, etc.)
    propertyType: 'house' | 'apartment' | 'villa' | 'luxury-villa' | 'commercial' | 'parking' | 'land' | 'other';
    floorNumber: number;
    totalFloors: number;
    lat: number;
    lng: number;
    // Mandatory amenities
    hasBalcony?: boolean;
    hasGarden?: boolean;
    hasElevator?: boolean;
    hasSecurity?: boolean;
    hasAirConditioning?: boolean;
    hasPool?: boolean;
    petsAllowed?: boolean;
    // Advanced property features
    furnishing: FurnishingStatus;
    heatingType: HeatingType;
    condition: PropertyCondition;
    viewType: ViewType;
    energyRating: EnergyRating;
    orientation: Orientation;
    // Rental-specific fields
    rentPeriod: RentPeriod;
    securityDeposit: number;
    minimumLeaseDuration: number;
    maximumLeaseDuration: number;
    availableFrom: string; // ISO date string for form input
    utilitiesIncluded: boolean;
    internetIncluded: boolean;
    tenantRequirements: string[];
    maxOccupants: number;
    // Daily rental fields (short-stay / luxury villa)
    checkInTime: string;
    checkOutTime: string;
    cleaningFee: number;
    cancellationPolicy: 'flexible' | 'moderate' | 'strict' | 'non-refundable' | '';
    breakfastIncluded: boolean;
    towelsIncluded: boolean;
    parkingIncluded: boolean;
    // Visit availability
    visitAvailability: VisitAvailability;
}

export interface ImageData {
    file: File | null;
    previewUrl: string;
    /** Where on the floor plan this photo was taken (photos only). */
    floorplanSpot?: FloorplanSpot;
}

/** A floor plan in the listing form: one per floor (Floor 1, Floor 2, Attic…). */
export interface FloorPlanDraft extends ImageData {
    label: string;
}

export const initialListingData: ListingData = {
    propertyId: '',
    title: '',
    listingType: 'sale',
    streetAddress: '',
    price: 0,
    isNegotiable: false,
    bedrooms: 0,
    bathrooms: 0,
    livingRooms: 0,
    kitchens: 0,
    diningRooms: 0,
    toilets: 0,
    storageRooms: 0,
    offices: 0,
    openPlanArea: 0,
    landArea: 0,
    buildingArea: 0,
    grossArea: 0,
    netArea: 0,
    parkingType: 'garage',
    sq_meters: 0,
    year_built: new Date().getFullYear(),
    constructionStatus: 'ready',
    expected_completion_year: 0,
    parking_spots: 0,
    specialFeatures: [],
    materials: [],
    amenities: [],
    description: '',
    image_tags: [],
    tourUrl: '',
    virtualTour360Url: '',
    propertyType: 'house',
    floorNumber: 1,
    totalFloors: 1,
    lat: 0,
    lng: 0,
    hasBalcony: undefined,
    hasGarden: undefined,
    hasElevator: undefined,
    hasSecurity: undefined,
    hasAirConditioning: undefined,
    hasPool: undefined,
    petsAllowed: undefined,
    // Advanced property features
    furnishing: 'any',
    heatingType: 'any',
    condition: 'any',
    viewType: 'any',
    energyRating: 'any',
    orientation: 'any',
    // Rental-specific fields
    rentPeriod: 'monthly',
    securityDeposit: 0,
    minimumLeaseDuration: 1,
    maximumLeaseDuration: 12,
    availableFrom: '',
    utilitiesIncluded: false,
    internetIncluded: false,
    tenantRequirements: [],
    maxOccupants: 1,
    // Daily rental fields (short-stay / luxury villa)
    checkInTime: '14:00',
    checkOutTime: '11:00',
    cleaningFee: 0,
    cancellationPolicy: '',
    breakfastIncluded: false,
    towelsIncluded: false,
    parkingIncluded: false,
    // Visit availability
    visitAvailability: {
        enabled: false,
        days: [1, 2, 3, 4, 5], // Mon-Fri
        startTime: '09:00',
        endTime: '18:00',
        slotDurationMinutes: 30,
        notes: '',
    },
};

// Languages corresponding to supported countries: Kosovo, Albania, North Macedonia, Serbia, Bosnia and Herzegovina, Croatia, Montenegro, Greece, Bulgaria, Romania
export const LANGUAGES = [
    'English',
    'Albanian',
    'Macedonian',
    'Serbian',
    'Bosnian',
    'Croatian',
    'Montenegrin',
    'Greek',
    'Bulgarian',
    'Romanian'
];
export const ALL_VALID_TAGS: readonly PropertyImageTag[] = PROPERTY_IMAGE_TAGS;

// --- Inline Validation ---

/** Validation messages for the listing form, keyed by field name. */
export type FieldErrors = Record<string, string>;

/**
 * Order used to decide which invalid field the form scrolls to first.
 * Matches the top-to-bottom order of the fields in the form.
 */
export const FIELD_ERROR_ORDER = [
    'country', 'city', 'title', 'price',
    'propertyType',
    'landArea', 'buildingArea', 'grossArea', 'netArea',
    'bedrooms', 'bathrooms', 'livingRooms', 'kitchens', 'diningRooms',
    'toilets', 'storageRooms', 'offices', 'openPlanArea',
    'parkingType', 'parking_spots',
    'totalFloors', 'floorNumber', 'hasElevator',
    'expectedCompletionYear',
    'description', 'images',
] as const;

/**
 * The form input each type attribute is entered in.
 *
 * The two sets of names differ — the API calls it `beds`, the form input is
 * `bedrooms` — so a rejected attribute has to be translated back before the
 * form can highlight it.
 */
export const ATTRIBUTE_FIELDS: Record<string, string> = {
    beds: 'bedrooms',
    baths: 'bathrooms',
    livingRooms: 'livingRooms',
    kitchens: 'kitchens',
    diningRooms: 'diningRooms',
    toilets: 'toilets',
    storageRooms: 'storageRooms',
    offices: 'offices',
    openPlanArea: 'openPlanArea',
    landArea: 'landArea',
    buildingArea: 'buildingArea',
    grossArea: 'grossArea',
    netArea: 'netArea',
    parking: 'parking_spots',
    parkingType: 'parkingType',
    floorNumber: 'floorNumber',
    totalFloors: 'totalFloors',
};

/**
 * Every field in error, `FIELD_ERROR_ORDER` first and anything it does not
 * name after it.
 *
 * The order list used to be the whole story, which meant an error on a field
 * missing from it was dropped from the summary and skipped by the scroll —
 * the seller got "Please fix the errors before submitting" over an empty
 * dialog, with nothing on the form marked. Ordering is a presentation
 * preference; it must not decide whether a problem is mentioned at all.
 */
export const orderedErrorFields = (errors: FieldErrors): string[] => {
    const ordered = FIELD_ERROR_ORDER.filter(field => errors[field]) as string[];
    const rest = Object.keys(errors).filter(field => errors[field] && !ordered.includes(field));

    return [...ordered, ...rest];
};

/** Anchor id used to scroll a field into view when validation fails. */
export const fieldAnchorId = (field: string) => `field-${field}`;

/** Minimal translate signature: `(key, fallback) => string`. */
type Translate = (key: string, fallback?: string) => string;

/** Types that occupy one floor of a larger building — the form asks which floor. */
const STACKED_TYPES: ReadonlySet<ListingData['propertyType']> = new Set(['apartment', 'commercial']);

/** Types that are a building in their own right — the form asks how many storeys. */
const STANDALONE_TYPES: ReadonlySet<ListingData['propertyType']> = new Set(['house', 'villa', 'luxury-villa']);

/**
 * Checks every mandatory field of a listing and returns a message per invalid
 * field. An empty result means the listing can be published.
 */
/** Shortest description a listing can be published with. */
export const MIN_DESCRIPTION_LENGTH = 50;

export const validateListing = (
    params: {
        listingData: ListingData;
        imageCount: number;
        selectedCountry: string;
        selectedCity: string;
    },
    t: Translate,
): FieldErrors => {
    const { listingData, imageCount, selectedCountry, selectedCity } = params;
    const errors: FieldErrors = {};

    if (!selectedCountry) {
        errors.country = t('newListing:validation.selectCountry', 'Please select a country');
    }
    if (!selectedCity) {
        errors.city = t('newListing:validation.selectCity', 'Please select a city');
    } else if (!listingData.lat || !listingData.lng) {
        errors.city = t('newListing:validation.setLocation', 'Please set the property location on the map');
    }

    if (!listingData.title.trim()) {
        errors.title = t('newListing:validation.titleRequired', 'Please enter a listing title');
    }

    if (!listingData.isNegotiable && (!listingData.price || listingData.price <= 0)) {
        errors.price = t('newListing:validation.invalidPrice', 'Please enter a valid price');
    }

    if (!listingData.description.trim()) {
        errors.description = t('newListing:validation.descriptionRequired', 'Please add a description of the property');
    } else if (listingData.description.trim().length < MIN_DESCRIPTION_LENGTH) {
        // A one-line description leaves the listing page with nothing to read
        // but a price: ask for a few sentences about the property itself.
        errors.description = t(
            'newListing:validation.descriptionTooShort',
            `Please describe the property in at least ${MIN_DESCRIPTION_LENGTH} characters — the rooms, condition, view and what is nearby.`,
        );
    }

    // At least one photo is mandatory - a listing without images cannot be published
    if (imageCount === 0) {
        errors.images = t('newListing:validation.imagesRequired', 'Please upload at least one image.');
    }

    // Floor details. Land and parking spaces have no storeys to describe, so the
    // whole block is skipped for them.
    if (hasHabitableInterior(listingData.propertyType)) {
        if (STACKED_TYPES.has(listingData.propertyType)) {
            // A unit inside a larger building: which floor it is on, and how many the building has.
            if (!listingData.floorNumber || listingData.floorNumber < 0) {
                errors.floorNumber = t('newListing:validation.apartmentFloorNumber', 'For apartments, please enter a valid floor number (1 or greater).');
            } else if (listingData.totalFloors && listingData.floorNumber > listingData.totalFloors) {
                errors.floorNumber = t('newListing:validation.floorExceedsTotal', 'Floor number cannot exceed the total number of floors.');
            }
            if (!listingData.totalFloors || listingData.totalFloors < 1) {
                errors.totalFloors = t('newListing:validation.apartmentTotalFloors', 'For apartments, please enter the total number of floors (1 or greater).');
            }
        }
        if (listingData.propertyType === 'apartment' && listingData.hasElevator === undefined) {
            // Asked of apartments only: a commercial unit is as often a street-level
            // shopfront as a floor in an office block, so "lift or not" has no answer to force.
            errors.hasElevator = t('newListing:validation.apartmentElevator', 'For apartments, please specify whether there is a lift/elevator (Yes or No).');
        }
        if (STANDALONE_TYPES.has(listingData.propertyType)
            && (!listingData.totalFloors || listingData.totalFloors < 1)) {
            errors.totalFloors = t('newListing:validation.houseTotalFloors', 'For houses and villas, please enter the total number of floors (1 or greater).');
        }
    }

    // Construction state — the pair is checked as a unit by the shared
    // validator. The completion year is optional (a project without an
    // announced handover date is a real listing), so this only fires when the
    // seller typed something that is not a usable year.
    const construction = validateConstruction({
        constructionStatus: listingData.constructionStatus,
        expectedCompletionYear: listingData.expected_completion_year || undefined,
    });
    if (!construction.isValid) {
        errors.expectedCompletionYear = t(
            'newListing:validation.completionYearInvalid',
            'Please enter a valid completion year, or leave it empty.',
        );
    }

    // Attributes are checked against the type they are filed under. A field
    // the type does not have is not an error — the payload filter drops it —
    // so this only fires on a value that is not a count.
    const attributes = validateTypeAttributes(listingData.propertyType, {
        beds: listingData.bedrooms,
        baths: listingData.bathrooms,
        livingRooms: listingData.livingRooms,
        kitchens: listingData.kitchens,
        diningRooms: listingData.diningRooms,
        toilets: listingData.toilets,
        storageRooms: listingData.storageRooms,
        offices: listingData.offices,
        openPlanArea: listingData.openPlanArea,
        landArea: listingData.landArea,
        buildingArea: listingData.buildingArea,
        grossArea: listingData.grossArea,
        netArea: listingData.netArea,
        parking: listingData.parking_spots,
        parkingType: listingData.parkingType,
        floorNumber: listingData.floorNumber,
        totalFloors: listingData.totalFloors,
    });
    if (!attributes.isValid) {
        const message = attributes.error ?? t(
            'newListing:validation.attributesInvalid',
            'Please check the details for this property type.',
        );
        // Report it against the input the seller can actually fix. Keying this
        // on `propertyType` meant the offending field was never painted red and
        // — since `propertyType` is not in `FIELD_ERROR_ORDER` — the summary
        // dialog came up naming nothing at all.
        errors[ATTRIBUTE_FIELDS[attributes.attribute ?? ''] ?? 'propertyType'] = message;
    }

    return errors;
};

