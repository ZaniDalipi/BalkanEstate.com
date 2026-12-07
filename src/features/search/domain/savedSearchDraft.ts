import type { Filters, SavedSearch } from '@/src/shared/types';

/**
 * Which search "Save search" saves, in order of priority:
 *   1. a drawn area, named after where it is;
 *   2. otherwise the form, when any of its fields is set, named by the AI;
 *   3. otherwise the map view, as "Area near …", without the empty filters.
 * With none of them there is nothing to save.
 */
export type SaveSource = 'drawn' | 'form' | 'view' | null;

/** True when the form holds something to search by (sort and country do not count). */
export const isFormSearchActive = (f: Filters): boolean =>
    f.query.trim() !== '' || f.minPrice !== null || f.maxPrice !== null || f.beds !== null || f.baths !== null ||
    f.livingRooms !== null || f.minSqft !== null || f.maxSqft !== null || f.sellerType !== 'any' || f.propertyType !== 'any';

export const saveSource = (hasDrawn: boolean, filters: Filters, hasView: boolean): SaveSource => {
    if (hasDrawn) return 'drawn';
    if (isFormSearchActive(filters)) return 'form';
    if (hasView) return 'view';
    return null;
};

/** A new saved search, created and last opened now, with nothing seen yet. */
export const newSavedSearch = (
    fields: { name: string; filters: Filters; drawnBoundsJSON: string | null },
    now: number,
): SavedSearch => ({
    id: `ss-${now}`,
    ...fields,
    createdAt: now,
    lastAccessed: now,
    seenPropertyIds: [],
});
