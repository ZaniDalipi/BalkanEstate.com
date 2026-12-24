import { describe, expect, it } from 'vitest';
import { initialFilters, type Filters } from '@/src/shared/types/models';
import { filtersFromSearch, hasSearchParams, searchFromFilters, keepToPage } from '../domain/searchCriteria';
import { RENT_DEFAULTS, VILLA_DEFAULTS } from '../domain/searchDefaults';
import { databaseText, extraSearchParams, searchArea, serverSearchFilters } from '../domain/databaseSearch';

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
            amenities: ['gym', 'parking'],
        };
        expect(filtersFromSearch(searchFromFilters(filters))).toEqual(filters);
    });

    it('gives the same link whatever order amenities were picked in', () => {
        const link = (amenities: string[]) => searchFromFilters({ ...initialFilters, amenities });
        expect(link(['parking', 'gym'])).toBe(link(['gym', 'parking']));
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

describe('what a page is about', () => {
    it('is in the link only where the page leaves it open', () => {
        expect(filtersFromSearch('listingType=sale&propertyType=house', VILLA_DEFAULTS)).toMatchObject({ listingType: 'sale', propertyType: 'luxury-villa' });
        expect(filtersFromSearch('listingType=rent&propertyType=house')).toMatchObject({ listingType: 'sale', propertyType: 'house' });
        expect(searchFromFilters({ ...VILLA_DEFAULTS, listingType: 'rent' }, '', VILLA_DEFAULTS)).toBe('listingType=rent');
        expect(searchFromFilters(RENT_DEFAULTS, '', RENT_DEFAULTS)).toBe('');
        expect(keepToPage({ ...initialFilters, listingType: 'rent', propertyType: 'villa' }, VILLA_DEFAULTS)).toMatchObject({ listingType: 'rent', propertyType: 'luxury-villa' });
        expect(filtersFromSearch('destination=Budva').query).toBe('Budva');
    });
});

describe('database search', () => {
    it('leaves the typed text to the page and sends the rest', () => {
        const filters = { ...initialFilters, beds: 5, query: 'Budva', furnishing: 'furnished' as const, maxBeds: 6 };
        expect(serverSearchFilters(filters)).toMatchObject({ beds: 5, query: '', listingType: 'sale' });
        expect(extraSearchParams(filters)).toEqual({ furnishing: 'furnished', maxBeds: '6', excludePropertyType: 'luxury-villa' });
    });

    it('sends amenities and yes/no features, in a stable order', () => {
        const filters = { ...initialFilters, propertyType: 'villa' as const, hasPool: true, hasBalcony: true, hasGarden: false, amenities: ['sauna', 'gym'] };
        expect(extraSearchParams(filters)).toEqual({ flags: 'hasBalcony,hasPool', features: ['gym', 'sauna'] });
    });

    it('looks up the typed words, each required, without what the index does not hold', () => {
        expect(databaseText('Budva')).toBe('"Budva"');
        expect(databaseText('sea view, Herceg-Novi, Montenegro')).toContain('"Herceg" "Novi"');
        expect(databaseText('sea view, Herceg-Novi, Montenegro')).not.toContain('Montenegro');
        expect(databaseText('in Skopje')).toBe('"Skopje"');
        expect(databaseText('Albania')).toBeNull();
        expect(databaseText('  ')).toBeNull();
    });

    it('asks the same question whatever the typed text or an older search leaves out', () => {
        const asked = serverSearchFilters({ ...initialFilters, beds: 2 });
        const more = { ...initialFilters, beds: 2, query: 'Budva' };
        expect(serverSearchFilters(more)).toEqual(asked);
        // Older saved searches lack the newer fields.
        const { hasAuction: _a, saleStatus: _s, ...older } = { ...initialFilters, beds: 2 };
        expect(serverSearchFilters(older as Filters)).toEqual(asked);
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
