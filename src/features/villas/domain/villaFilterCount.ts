import type { Filters } from '@/src/shared/types';

const CHOICES = ['country', 'viewType', 'furnishing', 'listingType'] as const satisfies readonly (keyof Filters)[];
const LIMITS = ['minPrice', 'maxPrice', 'beds', 'baths'] as const satisfies readonly (keyof Filters)[];

/** How many filters are set, for the badge on the filter button. */
export function villaFilterCount(filters: Filters): number {
    const flags = [
        filters.query.trim() !== '',
        filters.hasPool === true,
        filters.hasGarden === true,
        Boolean(filters.saleStatus) && filters.saleStatus !== 'available',
        ...CHOICES.map((key) => Boolean(filters[key]) && filters[key] !== 'any'),
        ...LIMITS.map((key) => filters[key] !== null && filters[key] !== undefined),
    ];
    return flags.filter(Boolean).length + filters.amenities.length;
}
