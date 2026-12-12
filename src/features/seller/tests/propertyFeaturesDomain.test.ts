import { describe, it, expect } from 'vitest';
import {
    INTERIOR_SELECTS, LAND_SELECTS, QUICK_AMENITIES, featureScope, hasAmenity, toggleAmenity,
} from '@/src/features/seller/domain/propertyFeatures';

describe('propertyFeatures domain', () => {
    it('matches amenities ignoring case and spaces; toggling adds the exact tag or removes all matches', () => {
        expect(hasAmenity(['  Sauna '], 'sauna')).toBe(true);
        expect(hasAmenity(undefined, 'sauna')).toBe(false);
        expect(toggleAmenity(undefined, 'gym')).toEqual(['gym']);
        expect(toggleAmenity(['Gym', 'pool', ' gym'], 'gym')).toEqual(['pool']);
    });

    it('scopes the questions by type', () => {
        expect(featureScope('apartment')).toEqual({ hasInterior: true, isLand: false, isParking: false });
        expect(featureScope('land')).toEqual({ hasInterior: false, isLand: true, isParking: false });
        expect(featureScope('parking')).toEqual({ hasInterior: false, isLand: false, isParking: true });
    });

    it('keeps the tables complete: 10 amenities, 6 interior and 2 land selects, each starting at "any"', () => {
        expect(QUICK_AMENITIES).toHaveLength(10);
        expect(INTERIOR_SELECTS.map(s => s.field)).toEqual(['furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation']);
        expect(LAND_SELECTS.map(s => s.field)).toEqual(['condition', 'viewType']);
        for (const s of [...INTERIOR_SELECTS, ...LAND_SELECTS]) expect(s.options[0][0]).toBe('any');
    });
});
