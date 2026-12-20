/**
 * The create-listing form's data: the form state shape and its initial
 * values. Pure: no React, no requests. The checks are in listingValidation.
 */
import type { PropertyImageTag, FurnishingStatus, HeatingType, PropertyCondition, ViewType, EnergyRating, Orientation, ListingType, RentPeriod, VisitAvailability, FloorplanSpot } from '@/src/shared/types';
import type { ConstructionStatus } from '@/src/shared/property/construction';
import { PROPERTY_IMAGE_TAGS } from '@/src/shared/types/property.types';
import type { ParkingType } from '@/src/shared/property/typeAttributes';
import { EMPTY_EXTRA_SPACES, type ExtraSpaceValues } from './extraSpaces';
import type { SpaceFormItem } from './spaceItems';

// --- Types ---

export type Step = 'init' | 'loading' | 'form' | 'preview' | 'floorplan' | 'payment' | 'success';

/**
 * How long the success celebration stays on screen before the seller is sent to
 * their dashboard. Shared so the countdown bar in ListingSuccessCelebration and
 * the redirect timer in useListingForm can never drift apart.
 */
export const SUCCESS_REDIRECT_MS = 4500;
export type Mode = 'ai' | 'manual';

/**
 * Balconies, terraces, basement, hallways and the parking area are held under
 * the API's own names (see `extraSpaces`), so they need no renaming anywhere.
 */
export interface ListingData extends ExtraSpaceValues {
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
    /** Each balcony, terrace, basement room and parking spot, optionally named. */
    spaceItems: SpaceFormItem[];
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
    ...EMPTY_EXTRA_SPACES,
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
    spaceItems: [],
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
