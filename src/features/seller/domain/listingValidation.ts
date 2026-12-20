/**
 * The checks run before a listing is published: every missing or invalid
 * field gets a message, in the order the form shows them. Pure.
 */
import { validateConstruction, validateSpaceItem, validateTypeAttributes } from '@/src/shared/utils/validation';
import { hasHabitableInterior } from '@/src/shared/constants/propertyTypes';
import type { ListingData } from './listingForm';
import { EXTRA_SPACE_FIELDS, pickExtraSpaces } from './extraSpaces';
import { rowsForKind, spaceItemErrorKey, spaceKindsForType, SPACE_FORM_FIELDS } from './spaceItems';
import { validateListingTimes } from './listingTimes';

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
