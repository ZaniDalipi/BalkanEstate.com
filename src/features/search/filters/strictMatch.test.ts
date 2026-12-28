import { describe, it, expect } from 'vitest';
import { initialFilters } from '@/types';
import type { Filters, Property } from '@/types';
import { filterProperties } from '@/utils/propertyUtils';

/** A search that wants everything it names shown to hold, distances included. */
const strict = (wanted: Partial<Filters>): Filters => ({ ...initialFilters, requireKnownDistances: true, ...wanted });

const tiranaRequest = strict({
    query: 'Tirana', country: 'albania', propertyType: 'apartment',
    minSqft: 76, maxSqft: 76, beds: 1, maxBeds: 1, minKitchens: 1, maxPrice: 200000,
    constructionStatus: 'under-construction', heatingType: 'electric',
    minFloorNumber: 15, maxFloorNumber: 15, energyRating: 'A+',
    maxDistanceToSchool: 0.5, amenities: ['floor heating', 'panoramic view'],
});

describe('a detailed search keeps only listings that meet every criterion', () => {
    const match = {
        id: 'match', lat: 41.33, lng: 19.82, city: 'Tirana', address: 'Rruga e Kavajës', country: 'Albania',
        price: 180000, sqft: 76, beds: 1, kitchens: 1, propertyType: 'apartment', listingType: 'sale',
        status: 'active', seller: { type: 'agent' }, constructionStatus: 'under-construction',
        heatingType: 'electric', floorNumber: 15, energyRating: 'A+', distanceToSchool: 0.3,
        amenities: ['Panoramic view'], specialFeatures: ['Electric floor heating'],
        description: '', materials: [], yearBuilt: 2027,
    } as unknown as Property;
    const filters = tiranaRequest;

    it('finds the listing that has everything', () => {
        expect(filterProperties([match], filters).map(p => p.id)).toEqual(['match']);
    });

    it.each([
        ['a different size', { sqft: 77 }],
        ['an extra bedroom', { beds: 2 }],
        ['a finished building', { constructionStatus: 'ready' }],
        ['another floor', { floorNumber: 14 }],
        ['a lower energy rating', { energyRating: 'A' }],
        ['no kitchen', { kitchens: 0 }],
        ['a missing amenity', { amenities: [], specialFeatures: ['Electric floor heating'] }],
        ['a school too far away', { distanceToSchool: 2 }],
        ['no school distance on record', { distanceToSchool: undefined }],
        ['a school distance stored as null', { distanceToSchool: null }],
    ])('leaves out a listing with %s', (_label, change) => {
        expect(filterProperties([{ ...match, ...change } as Property], filters)).toEqual([]);
    });
});

describe('unknown distances', () => {
    const unknown = { ...({} as Property), id: 'unknown', lat: 41.33, lng: 19.82, price: 1, sqft: 1,
        propertyType: 'apartment', listingType: 'sale', status: 'active', seller: { type: 'agent' } } as Property;

    it('pass a manual distance filter, as before', () => {
        expect(filterProperties([unknown], { ...initialFilters, maxDistanceToSea: 1 })).toHaveLength(1);
    });

    it('are left out of a strict search with a distance filter', () => {
        expect(filterProperties([unknown], strict({ maxDistanceToSea: 1 }))).toEqual([]);
    });

    it('do not matter to a strict search without a distance filter', () => {
        expect(filterProperties([unknown], strict({}))).toHaveLength(1);
    });
});

describe('the server\'s reading of the whole listing', () => {
    const base = { ...({} as Property), id: 'x', lat: 41.33, lng: 19.82, price: 1, sqft: 1, amenities: [],
        propertyType: 'apartment', listingType: 'sale', status: 'active', seller: { type: 'agent' } } as Property;
    const filters = strict({ amenities: ['floor heating|ngrohje në dysheme'], hasElevator: true });

    it('keeps a listing it found, though the list does not show the feature', () => {
        expect(filterProperties([base], filters, { featureMatches: new Set(['x']) })).toHaveLength(1);
    });

    it('drops a listing it did not find, though a tag looks right', () => {
        const tagged = { ...base, amenities: ['floor heating'], hasElevator: true } as Property;
        expect(filterProperties([tagged], filters, { featureMatches: new Set() })).toEqual([]);
    });

    it('falls back to the fields the list carries until it answers', () => {
        const tagged = { ...base, amenities: ['Floor heating'], hasElevator: true } as Property;
        expect(filterProperties([tagged], filters)).toHaveLength(1);
        expect(filterProperties([base], filters)).toEqual([]);
    });

    it('still checks a "no" against the listing itself', () => {
        const noPets = strict({ amenities: ['sauna'], petsAllowed: false });
        const allowsPets = { ...base, petsAllowed: true } as Property;
        expect(filterProperties([allowsPets], noPets, { featureMatches: new Set(['x']) })).toEqual([]);
    });
});
