import { describe, expect, it } from 'vitest';
import { initialFilters } from '@/types';
import { filtersFromSearch, hasSearchParams, searchFromFilters } from './searchUrl';
import { extraSearchParams, searchArea, serverSearchFilters } from './serverSearchFilters';

describe('search URL', () => {
    it('writes only the filters that were changed', () => {
        expect(searchFromFilters(initialFilters)).toBe('');
        expect(searchFromFilters({ ...initialFilters, beds: 5 })).toBe('beds=5');
    });

    it('round-trips text, numbers, flags, choices and amenities', () => {
        const filters = {
            ...initialFilters,
            query: 'Budva',
            country: 'montenegro',
            beds: 3,
            maxPrice: 300000,
            hasPool: true,
            furnishing: 'furnished' as const,
            amenities: ['parking', 'gym'],
        };
        expect(filtersFromSearch(searchFromFilters(filters))).toEqual(filters);
    });

    it('drops values that do not parse', () => {
        const filters = filtersFromSearch('?beds=abc&maxPrice=-5&country=narnia&hasPool=yes&furnishing=x');
        expect(filters).toEqual(initialFilters);
    });

    it('reads the older ?city= spelling and rewrites it as q', () => {
        expect(filtersFromSearch('?city=Tirana').query).toBe('Tirana');
        expect(searchFromFilters(filtersFromSearch('?city=Tirana'), '?city=Tirana')).toBe('q=Tirana');
    });

    it('keeps parameters that are not filters and removes cleared ones', () => {
        expect(searchFromFilters(initialFilters, '?beds=2&lat=42&utm_source=x')).toBe('lat=42&utm_source=x');
        expect(hasSearchParams('?lat=42')).toBe(false);
        expect(hasSearchParams('?beds=2')).toBe(true);
    });
});

describe('database search', () => {
    it('leaves the typed text to the page and sends the rest', () => {
        const filters = { ...initialFilters, beds: 5, query: 'Budva', furnishing: 'furnished' as const, maxBeds: 6 };
        expect(serverSearchFilters(filters)).toMatchObject({ beds: 5, query: '', listingType: 'sale' });
        expect(extraSearchParams(filters)).toEqual({ furnishing: 'furnished', maxBeds: '6' });
    });

    it('covers the map view and stays the same for a small pan', () => {
        const view = (lat: number) => JSON.stringify({ _southWest: { lat, lng: 19.3 }, _northEast: { lat: lat + 0.4, lng: 19.7 } });
        const area = searchArea(view(41.27))!;
        expect(area.south).toBeLessThanOrEqual(41.27);
        expect(area.north).toBeGreaterThanOrEqual(41.67);
        expect(searchArea(view(41.271))).toEqual(area);
        expect(searchArea('nope')).toBeNull();
    });
});
