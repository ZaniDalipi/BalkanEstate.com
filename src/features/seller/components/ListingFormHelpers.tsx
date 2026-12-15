import React, { useState, useRef, useEffect, memo } from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyImageTag, FurnishingStatus, HeatingType, PropertyCondition, ViewType, EnergyRating, Orientation, ListingType, RentPeriod, VisitAvailability, FloorplanSpot } from '@/types';
import type { ConstructionStatus } from '@/shared/property/construction';
import { PROPERTY_IMAGE_TAGS } from '@/shared/types/property.types';
import { validateConstruction, validateTypeAttributes } from '@/shared/utils/validation';
import type { ParkingType } from '@/shared/property/typeAttributes';
import { Button } from '@/components/ui/liquid-glass-button';
import { hasHabitableInterior } from '@/shared/constants/propertyTypes';
import { validateListingTimes } from '../utils/listingTimes';
import {
    EMPTY_EXTRA_SPACES,
    EXTRA_SPACE_FIELDS,
    pickExtraSpaces,
    type ExtraSpaceValues,
} from '../domain/extraSpaces';
import { validateSpaceItem } from '@/shared/utils/validation';
import {
    rowsForKind,
    spaceItemErrorKey,
    spaceKindsForType,
    SPACE_FORM_FIELDS,
    type SpaceFormItem,
} from '../domain/spaceItems';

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

// --- CSS Class Constants (Liquid Glass Design) ---

export const inputBaseClasses = "glass-input block w-full text-base px-4 py-2.5 transition-all";
export const labelClasses = "block text-sm font-medium text-gray-500 mb-1.5";
export const selectClasses = "glass-input block w-full text-base px-4 py-2.5 pr-10 appearance-none transition-all cursor-pointer";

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
    'hallways', 'parkingType',
    'balconies', 'balconyArea', 'terraces', 'terraceArea',
    'basementRooms', 'basementArea', 'parking_spots', 'parkingArea',
    'totalFloors', 'floorNumber', 'hasElevator',
    'expectedCompletionYear',
    'checkInTime', 'checkOutTime', 'visitAvailability',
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
    // Held under their API names, so each is its own form field.
    ...Object.fromEntries(EXTRA_SPACE_FIELDS.map((field) => [field, field])),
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
        ...pickExtraSpaces(listingData),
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

    // Each named balcony, terrace, basement room or parking spot.
    for (const kind of spaceKindsForType(listingData.propertyType)) {
        const { count, area } = SPACE_FORM_FIELDS[kind];
        rowsForKind(listingData.spaceItems, kind, listingData[count], listingData[area]).forEach((row, index) => {
            const check = validateSpaceItem(row);
            if (!check.isValid) {
                errors[spaceItemErrorKey(kind, index)] = t(
                    `seller:createListing.spaces.errors.${check.code}`,
                    check.error ?? 'Please check this space.',
                );
            }
        });
    }

    // Check-in / check-out and viewing hours: real 24-hour times, in order.
    Object.assign(errors, validateListingTimes(listingData, t));

    return errors;
};

/** Red ring/border applied to an invalid input. */
export const errorFieldClasses = "!border-red-500 !ring-1 !ring-red-500 focus:!border-red-500 focus:!ring-red-500";

/** Marks a label of a required field that is currently missing. */
export const errorLabelClasses = "!text-red-600";

/** Inline red message shown underneath an invalid field. */
export const FieldError: React.FC<{ message?: string; className?: string }> = ({ message, className = '' }) => {
    if (!message) return null;
    return (
        <p role="alert" className={`mt-1 flex items-center gap-1 text-xs font-medium text-red-600 ${className}`}>
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            {message}
        </p>
    );
};

/** Red asterisk marking a required field. */
export const RequiredMark: React.FC = () => (
    <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>
);

// Legacy floating label classes (kept for backward compatibility)
export const floatingInputClasses = "glass-input block px-2.5 pb-2.5 pt-4 w-full text-base appearance-none peer";
export const floatingLabelClasses = "absolute text-base text-gray-400 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 peer-focus:px-2 peer-focus:text-blue-600 peer-placeholder-shown:scale-100 peer-placeholder-shown:-translate-y-1/2 peer-placeholder-shown:top-1/2 peer-placeholder-shown:bg-transparent peer-focus:top-2 peer-focus:scale-75 peer-focus:-translate-y-4 peer-focus:bg-white start-1 peer-focus:text-blue-600";
export const floatingSelectLabelClasses = "absolute text-base text-gray-400 duration-300 transform -translate-y-4 scale-75 top-2 z-10 origin-[0] bg-white px-2 start-1";

// --- Helper Icons ---

export const CheckCircleIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

// --- Sub-components ---

export const ImageTagSelector: React.FC<{
    value: string;
    options: readonly string[];
    onChange: (tag: string) => void;
}> = memo(({ value, options, onChange }) => {
    const { t } = useTranslation(['seller', 'property']);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleSelect = (tag: string) => {
        onChange(tag);
        setIsOpen(false);
    };

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
        };
    }, []);

    // Labels shared with the property gallery filters (property:photos.categories)
    const getTagLabel = (tag: string) =>
        t(`property:photos.categories.${tag}`, { defaultValue: tag.replace(/_/g, ' ') });

    const selectedLabel = value ? getTagLabel(value) : t('seller:createListing.imageTags.selectTag', 'Select Tag');

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full glass-input px-3 py-2 text-sm font-semibold flex justify-between items-center"
            >
                {selectedLabel}
                <svg className={`w-4 h-4 ml-2 transition-transform text-gray-400 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            {isOpen && (
                <ul className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl max-h-64 overflow-y-auto shadow-xl py-1">
                    {options.map(tag => (
                        <li
                            key={tag}
                            onClick={() => handleSelect(tag)}
                            className={`px-3 py-2 text-sm cursor-pointer transition-colors ${tag === value ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-700 hover:bg-gray-100'}`}
                        >
                            {getTagLabel(tag)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
});


export const TagListInput: React.FC<{
    tags: string[];
    setTags: (tags: string[]) => void;
    label: string;
}> = memo(({ tags, setTags, label }) => {
    const { t } = useTranslation(['seller']);
    const [inputValue, setInputValue] = useState('');
    const inputId = `tag-input-${label.toLowerCase().replace(/\s+/g, '-')}`;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const newTag = inputValue.trim();
            if (newTag && !tags.includes(newTag)) {
                setTags([...tags, newTag]);
            }
            setInputValue('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    return (
        <div>
             <label htmlFor={inputId} className="block text-sm font-medium text-gray-500 mb-1">{label}</label>
            <div
                className={`${inputBaseClasses} flex flex-wrap items-center gap-2 h-auto py-1 cursor-text`}
                onClick={() => document.getElementById(inputId)?.focus()}
            >
                {tags.map(tag => (
                    <div key={tag} className="flex items-center gap-1 glass-badge text-sm font-semibold px-2.5 py-1 text-blue-600">
                        <span>{tag}</span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); removeTag(tag); }} className="text-gray-400 hover:text-gray-600 transition-colors" aria-label={`Remove ${tag}`}>&times;</button>
                    </div>
                ))}
                <input
                    id={inputId}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={tags.length === 0 ? t('seller:createListing.fields.addTags') : ""}
                    className="flex-grow bg-transparent outline-none text-base h-8 text-gray-900 placeholder:text-gray-300"
                />
            </div>
        </div>
    );
});

// Tri-State Checkbox Component (No/Any/Yes)
export const TriStateCheckbox: React.FC<{
    label: string;
    value: boolean | undefined;
    onChange: (value: boolean | undefined) => void;
    /** Validation message - renders the control in red with the message underneath. */
    error?: string;
    /** Optional id on the wrapper, used to scroll the field into view on validation errors. */
    anchorId?: string;
}> = memo(({ label, value, onChange, error, anchorId }) => {
    const { t } = useTranslation(['seller']);
    const handleClick = () => {
        if (value === undefined) {
            onChange(true); // undefined -> Yes (true)
        } else if (value === true) {
            onChange(false); // Yes -> No (false)
        } else {
            onChange(undefined); // No -> Any (undefined)
        }
    };

    return (
        <div className="flex flex-col gap-2" id={anchorId}>
            <label className={`block text-sm font-medium ${error ? 'text-red-600' : 'text-gray-500'}`}>{label}</label>
            <div className={`flex gap-2 ${error ? 'rounded-lg ring-1 ring-red-500 p-1 -m-1' : ''}`}>
                <Button
                    type="button"
                    variant={value === false ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(false)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.no', 'No')}
                </Button>
                <Button
                    type="button"
                    variant={value === undefined ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(undefined)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.any', 'Any')}
                </Button>
                <Button
                    type="button"
                    variant={value === true ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(true)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.yes', 'Yes')}
                </Button>
            </div>
            <FieldError message={error} className="!mt-0" />
        </div>
    );
});
