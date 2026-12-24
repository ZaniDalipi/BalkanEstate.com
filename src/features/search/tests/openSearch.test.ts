import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@/src/app/router/navigation', () => ({ navigate }));

import { initialFilters, type Filters } from '@/src/shared/types/models';
import { lastSearchFilters, openSavedSearch, openSearch, openUnfilteredSearch } from '../index';
import { openRentals } from '../presentation/openSearch';
import { recallSearch, rememberSearch } from '../data/lastSearch';

describe('openSearch', () => {
    beforeEach(() => { rememberSearch(''); navigate.mockClear(); });

    it('puts the search in the link', () => {
        openSearch({ query: 'Budva', country: 'montenegro' }, { direction: 'back' });
        expect(navigate).toHaveBeenCalledWith('/search?q=Budva&country=montenegro', { direction: 'back' });
    });

    it('adds to the last search', () => {
        rememberSearch('beds=3&q=Bar');
        openSearch({ query: 'Budva' });
        expect(navigate).toHaveBeenCalledWith('/search?q=Budva&beds=3', undefined);
        expect(lastSearchFilters()).toMatchObject({ beds: 3, query: 'Budva' });
    });

    it('hands a rental search over in the link, with everything it asks for', () => {
        openRentals({ ...initialFilters, listingType: 'rent', query: 'Tirana', beds: 2, maxBeds: 2, maxPrice: 600 });
        const [url] = navigate.mock.lastCall!;
        expect(Object.fromEntries(new URL(url, 'http://x').searchParams)).toEqual({ q: 'Tirana', beds: '2', maxBeds: '2', maxPrice: '600', saleStatus: 'available' });
        openRentals({ ...initialFilters, listingType: 'rent', saleStatus: 'all' });
        expect(navigate).toHaveBeenLastCalledWith('/rentals', undefined);
    });

    it('forgets the last search when nothing is left of it', () => {
        rememberSearch('q=Bar');
        openSearch({ query: '' });
        expect(navigate).toHaveBeenLastCalledWith('/search', undefined);
        expect(recallSearch()).toBe('');
        rememberSearch('beds=3');
        openUnfilteredSearch();
        expect(recallSearch()).toBe('');
    });

    it('opens an area without filters', () => {
        openUnfilteredSearch(AREA);
        expect(navigate).toHaveBeenLastCalledWith('/search?area=42%2C18%2C43%2C19');
        expect(recallSearch()).toBe('area=42%2C18%2C43%2C19');
    });
});

const AREA = '{"_southWest":{"lat":42,"lng":18},"_northEast":{"lat":43,"lng":19}}';

describe('openSavedSearch', () => {
    const opened = (filters: Partial<Filters>, drawnBoundsJSON: string | null = null) => {
        openSavedSearch({ filters: { ...initialFilters, ...filters }, drawnBoundsJSON });
        const { pathname, searchParams } = new URL(navigate.mock.lastCall![0], 'http://x');
        return [pathname, Object.fromEntries(searchParams)];
    };
    beforeEach(() => { rememberSearch('beds=9'); navigate.mockClear(); });

    it('restores every filter and the area on the buy page, and nothing of the last search', () => {
        expect(opened({ query: 'Budva', maxPrice: 200000, hasPool: true, amenities: ['sauna'], sortBy: 'price_asc' }, AREA))
            .toEqual(['/search', { q: 'Budva', maxPrice: '200000', hasPool: 'true', amenities: 'sauna', sortBy: 'price_asc', area: '42,18,43,19' }]);
        expect(lastSearchFilters()).toMatchObject({ query: 'Budva', beds: null });
    });

    it('opens rentals and luxury villas on their own pages', () => {
        expect(opened({ listingType: 'rent', saleStatus: 'available', beds: 2 })).toEqual(['/rentals', { saleStatus: 'available', beds: '2' }]);
        expect(opened({ listingType: 'sale', propertyType: 'luxury-villa' })).toEqual(['/villas', { listingType: 'sale' }]);
        expect(recallSearch()).toBe('beds=9');
    });

    it('opens a search from before some filters existed, and leaves an unreadable area out', () => {
        openSavedSearch({ filters: { beds: 3 } as Filters, drawnBoundsJSON: 'broken' });
        expect(navigate).toHaveBeenLastCalledWith('/search?beds=3');
    });
});
