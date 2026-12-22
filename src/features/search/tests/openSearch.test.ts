import { beforeEach, describe, expect, it, vi } from 'vitest';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@/src/app/router/navigation', () => ({ navigate }));

import { initialFilters } from '@/types';
import { lastSearchFilters, openSearch, openUnfilteredSearch } from '../index';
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
});
