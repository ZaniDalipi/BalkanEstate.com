import { describe, it, expect } from 'vitest';
import { initialFilters } from '@/src/shared/types/models';
import { applyFilterChange, bedroomOptionLabel, bedsWithinRange } from '@/src/shared/property/bedroomFilter';

describe('bedroomOptionLabel', () => {
    it('reads "2" for exactly two, "2–3" for a range and "2+" otherwise', () => {
        expect(bedroomOptionLabel(2, { beds: 2, maxBeds: 2 })).toBe('2');
        expect(bedroomOptionLabel(2, { beds: 2, maxBeds: 3 })).toBe('2–3');
        expect(bedroomOptionLabel(2, { beds: 2, maxBeds: null })).toBe('2+');
        expect(bedroomOptionLabel(3, { beds: 2, maxBeds: 2 })).toBe('3+');
    });
});

describe('bedsWithinRange', () => {
    it('keeps only the asked count when it is exact', () => {
        const exact = { beds: 2, maxBeds: 2 };
        expect([1, 2, 3].map(n => bedsWithinRange(n, exact))).toEqual([false, true, false]);
    });

    it('treats a listing without a count as none', () => {
        expect(bedsWithinRange(undefined, { beds: 1, maxBeds: null })).toBe(false);
        expect(bedsWithinRange(undefined, { beds: null, maxBeds: 2 })).toBe(true);
    });
});

describe('applyFilterChange', () => {
    it('drops the maximum when bedrooms are picked by hand, and only then', () => {
        const exact = { ...initialFilters, beds: 2, maxBeds: 2 };
        expect(applyFilterChange(exact, 'beds', 3)).toMatchObject({ beds: 3, maxBeds: null });
        expect(applyFilterChange(exact, 'beds', null)).toMatchObject({ beds: null, maxBeds: null });
        expect(applyFilterChange(exact, 'baths', 2)).toMatchObject({ beds: 2, maxBeds: 2, baths: 2 });
    });
});

describe('applyFilterPatch', () => {
    it('changes several fields in one go, so a price range is one search', async () => {
        const { applyFilterPatch } = await import('@/src/shared/property/bedroomFilter');
        const next = applyFilterPatch({ ...initialFilters, minPrice: 5 }, { minPrice: 100_000, maxPrice: 300_000 });
        expect(next.minPrice).toBe(100_000);
        expect(next.maxPrice).toBe(300_000);
    });

    it('keeps the rule that a hand-picked bedroom count drops any maximum', async () => {
        const { applyFilterPatch } = await import('@/src/shared/property/bedroomFilter');
        expect(applyFilterPatch({ ...initialFilters, beds: 2, maxBeds: 3 }, { beds: 1 }).maxBeds).toBeNull();
    });
});
