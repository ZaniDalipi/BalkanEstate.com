/** Which listing fields the main form shows, for its memo comparator. */
import type { ListingData } from '../../../domain/listingForm';

/**
 * Fields this component never renders, so a change to one of them cannot
 * change anything on screen here.
 *
 * They are skipped for the reason the memo exists at all: they are the large,
 * frequently-rewritten ones — a description being typed, an image list being
 * reordered — and re-rendering the map picker on every keystroke of the
 * description is what this comparator was written to avoid.
 */
export const UNRENDERED_LISTING_FIELDS: ReadonlySet<string> = new Set([
    'description',
    'image_tags',
    'amenities',
    'specialFeatures',
    'materials',
    'tenantRequirements',
    'visitAvailability',
]);

/**
 * Compare the listing data this component actually shows.
 *
 * Deliberately a deny-list. It used to be an allow-list of every field to
 * compare, which meant adding a field to the form and forgetting to add it
 * here produced an input that silently would not change: React saw equal
 * props and skipped the render, so the number on screen stayed put while the
 * state behind it moved. Three fields had drifted that way.
 *
 * Inverted, the failure mode inverts with it. Forget to list a new field and
 * the worst that happens is one extra re-render; the field still works. A
 * test holds the exclusions to fields this component does not read.
 */
export const listingDataEqual = (a: ListingData, b: ListingData): boolean => {
    if (a === b) return true;

    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        if (UNRENDERED_LISTING_FIELDS.has(key)) continue;
        if (a[key as keyof ListingData] !== b[key as keyof ListingData]) return false;
    }

    return true;
};
