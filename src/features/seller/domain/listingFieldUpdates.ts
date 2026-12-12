/** How the form's plain fields change. */
import type { ListingData } from './listingForm';

/**
 * Sets one field from its input; a number box left empty stays ''. Luxury
 * villas can be listed for sale or rent: only a rental switched to a villa
 * defaults to per-night pricing (the villa booking flow is per-night).
 */
export const withPropertyField = (prev: ListingData, name: string, value: string, numeric: boolean): ListingData => {
    const updated = { ...prev, [name]: numeric ? (value === '' ? '' : Number(value)) : value } as ListingData;
    if (name === 'propertyType' && value === 'luxury-villa' && prev.listingType === 'rent') {
        updated.rentPeriod = 'daily';
    }
    return updated;
};

/** Sale or rent; a luxury villa switched to rent defaults to per-night (daily) pricing. */
export const withListingType = (prev: ListingData, listingType: ListingData['listingType']): ListingData => ({
    ...prev,
    listingType,
    ...(listingType === 'rent' && prev.propertyType === 'luxury-villa' ? { rentPeriod: 'daily' as const } : {}),
});

/** Sets the tag of the photo at `index`, adding it when the photo had none. */
export const withImageTag = (tags: ListingData['image_tags'], index: number, tag: string): ListingData['image_tags'] => {
    const next = [...tags];
    const at = next.findIndex(t => t.index === index);
    if (at > -1) next[at] = { ...next[at], tag };
    else next.push({ index, tag });
    return next;
};

/** Adds or removes a weekday from the visit days. */
export const withVisitDayToggled = (prev: ListingData, day: number): ListingData => {
    const days = prev.visitAvailability.days.includes(day)
        ? prev.visitAvailability.days.filter(d => d !== day)
        : [...prev.visitAvailability.days, day];
    return { ...prev, visitAvailability: { ...prev.visitAvailability, days } };
};
