/**
 * What the listing form's features step asks for each property type, the
 * quick-pick amenities, and the option lists of the detail selects.
 * No React; the labels are translation keys.
 */
import type { SoftIconName } from '@/src/shared/illustrations/types';
import { hasHabitableInterior } from '@/src/shared/constants/propertyTypes';
import type { PropertyType } from '@/src/shared/types/property.types';

/**
 * Quick-pick amenities. The `tag` strings are exactly what the villa/rental
 * filters match on (e.g. 'sauna', 'wine cellar', 'panoramic view'), so a
 * one-tap choice makes the listing discoverable by those filters — no need for
 * the seller to type the precise wording.
 */
export const QUICK_AMENITIES: readonly { tag: string; labelKey: string; fallback: string; icon: SoftIconName }[] = [
    { tag: 'sauna',          labelKey: 'seller:createListing.quickAmenities.sauna',       fallback: 'Sauna',        icon: 'spa' },
    { tag: 'wine cellar',    labelKey: 'seller:createListing.quickAmenities.wineCellar',  fallback: 'Wine Cellar',  icon: 'wine' },
    { tag: 'panoramic view', labelKey: 'seller:createListing.quickAmenities.panoramic',   fallback: 'Panoramic',    icon: 'mountain' },
    { tag: 'jacuzzi',        labelKey: 'seller:createListing.quickAmenities.jacuzzi',     fallback: 'Jacuzzi',      icon: 'bath' },
    { tag: 'hot tub',        labelKey: 'seller:createListing.quickAmenities.hotTub',      fallback: 'Hot Tub',      icon: 'pool' },
    { tag: 'gym',            labelKey: 'seller:createListing.quickAmenities.gym',         fallback: 'Gym',          icon: 'bolt' },
    { tag: 'fireplace',      labelKey: 'seller:createListing.quickAmenities.fireplace',   fallback: 'Fireplace',    icon: 'flame' },
    { tag: 'bbq',            labelKey: 'seller:createListing.quickAmenities.bbq',         fallback: 'BBQ',          icon: 'kitchen' },
    { tag: 'home cinema',    labelKey: 'seller:createListing.quickAmenities.homeCinema',  fallback: 'Home Cinema',  icon: 'video' },
    { tag: 'beach access',   labelKey: 'seller:createListing.quickAmenities.beachAccess', fallback: 'Beach Access', icon: 'sea' },
];

const sameTag = (a: string, tag: string) => a.trim().toLowerCase() === tag;

/** Whether the amenity list already holds `tag` (ignoring case and spaces). */
export const hasAmenity = (amenities: string[] | undefined, tag: string): boolean =>
    (amenities || []).some(a => sameTag(a, tag));

/** Adds `tag`, or removes every entry matching it. */
export function toggleAmenity(amenities: string[] | undefined, tag: string): string[] {
    const current = amenities || [];
    return hasAmenity(current, tag) ? current.filter(a => !sameTag(a, tag)) : [...current, tag];
}

/**
 * Which feature questions make sense for this listing.
 *   · An interior means balconies, lifts, air conditioning, pets and the
 *     furnishing/heating/condition block are all worth asking about.
 *   · Land and parking spaces have none of that; land alone keeps the
 *     outdoor questions (vegetation, water source) under its own labels.
 */
export function featureScope(type: PropertyType) {
    return { hasInterior: hasHabitableInterior(type), isLand: type === 'land', isParking: type === 'parking' };
}

export interface DetailSelect {
    /** The ListingData field, also the select's id and name. */
    field: 'furnishing' | 'heatingType' | 'condition' | 'viewType' | 'energyRating' | 'orientation';
    labelKey: string;
    /** [value, translation key] pairs, in order. */
    options: readonly (readonly [string, string])[];
}

const ADV = 'seller:createListing.advancedDetails';
const LAND = 'seller:createListing.landDetails';
const keyed = (base: string, pairs: readonly (readonly [string, string])[]) =>
    pairs.map(([value, key]) => [value, `${base}.${key}`] as const);

/** Furnishing, heating, condition, view, energy and orientation: asked with an interior. */
export const INTERIOR_SELECTS: readonly DetailSelect[] = [
    { field: 'furnishing', labelKey: `${ADV}.furnishing.label`, options: keyed(`${ADV}.furnishing`, [
        ['any', 'notSpecified'], ['furnished', 'furnished'], ['semi-furnished', 'semiFurnished'], ['unfurnished', 'unfurnished'],
    ]) },
    { field: 'heatingType', labelKey: `${ADV}.heatingType.label`, options: keyed(`${ADV}.heatingType`, [
        ['any', 'notSpecified'], ['central', 'central'], ['electric', 'electric'], ['gas', 'gas'], ['oil', 'oil'],
        ['heat-pump', 'heatPump'], ['solar', 'solar'], ['wood', 'wood'], ['none', 'none'],
    ]) },
    { field: 'condition', labelKey: `${ADV}.condition.label`, options: keyed(`${ADV}.condition`, [
        ['any', 'notSpecified'], ['new', 'new'], ['excellent', 'excellent'], ['good', 'good'], ['fair', 'fair'],
        ['needs-renovation', 'needsRenovation'],
    ]) },
    { field: 'viewType', labelKey: `${ADV}.viewType.label`, options: keyed(`${ADV}.viewType`, [
        ['any', 'notSpecified'], ['sea', 'sea'], ['mountain', 'mountain'], ['city', 'city'], ['park', 'park'],
        ['garden', 'garden'], ['street', 'street'],
    ]) },
    { field: 'energyRating', labelKey: `${ADV}.energyRating.label`, options: keyed(`${ADV}.energyRating`, [
        ['any', 'notSpecified'], ['A+', 'aPlus'], ['A', 'a'], ['B', 'b'], ['C', 'c'], ['D', 'd'], ['E', 'e'], ['F', 'f'], ['G', 'g'],
    ]) },
    { field: 'orientation', labelKey: `${ADV}.orientation.label`, options: keyed(`${ADV}.orientation`, [
        ['any', 'notSpecified'], ['north', 'north'], ['northEast', 'northEast'], ['east', 'east'], ['southEast', 'southEast'],
        ['south', 'south'], ['southWest', 'southWest'], ['west', 'west'], ['northWest', 'northWest'],
    ]) },
];

/** Land and parking: the same condition and view fields under land wording. */
export const LAND_SELECTS: readonly DetailSelect[] = [
    { field: 'condition', labelKey: `${LAND}.condition.label`, options: keyed(`${LAND}.condition`, [
        ['any', 'notSpecified'], ['excellent', 'readyToBuild'], ['good', 'cleared'], ['fair', 'partiallyCleared'],
        ['needs-renovation', 'needsClearing'],
    ]) },
    { field: 'viewType', labelKey: `${LAND}.viewAccess.label`, options: keyed(`${LAND}.viewAccess`, [
        ['any', 'notSpecified'], ['sea', 'seaView'], ['mountain', 'mountainView'], ['city', 'cityView'], ['park', 'parkView'],
        ['garden', 'natureView'], ['street', 'roadAccess'],
    ]) },
];
