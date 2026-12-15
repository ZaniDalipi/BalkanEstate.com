import { describe, it, expect } from 'vitest';
import type { Property } from '@/src/shared/types';
import { initialListingData, type ImageData, type ListingData } from '../domain/listingForm';
import { listingFloorplanLevels, listingImageUrls } from '../domain/listingPayload';
import {
    fieldFailuresOf, listingLimitReached, monthlyLimitCounts, placeChanged, refusalMessage, usableDistances,
} from '../domain/listingSubmitRules';
import {
    appendedImageTags, floorAfterRemoving, floorplanFileProblem, imageSlots, remapPhotoSpots, reorderImages, tagsWithoutImage,
} from '../domain/listingImages';
import { withImageTag, withListingType, withPropertyField, withVisitDayToggled } from '../domain/listingFieldUpdates';
import { floorplansFromProperty, imagesFromProperty } from '../domain/listingFromProperty';

const data = (over: Partial<ListingData> = {}): ListingData => ({ ...initialListingData, ...over });
const file = new File(['x'], 'a.jpg');
const img = (url: string, withFile = false): ImageData => ({ file: withFile ? file : null, previewUrl: url });

describe('listing allowance', () => {
    const june = new Date(2027, 5, 15);
    it('free: counts active listings against the limit (3 unless set)', () => {
        expect(listingLimitReached({ subscription: { activeListingsCount: 2 } }, june)).toBe(false);
        expect(listingLimitReached({ subscription: { activeListingsCount: 3 } }, june)).toBe(true);
        expect(listingLimitReached({ subscription: { listingsLimit: 5, activeListingsCount: 4 } }, june)).toBe(false);
        expect(listingLimitReached({}, june)).toBe(false);
    });
    it('pro: counts this month, from zero once the month has turned', () => {
        const pro = (created: number, reset: string | undefined) => ({
            subscriptionPlan: 'pro_monthly', subscription: { tier: 'pro', listingsCreatedThisMonth: created, monthResetDate: reset },
        });
        expect(listingLimitReached(pro(20, new Date(2027, 5, 1).toISOString()), june)).toBe(true);
        expect(listingLimitReached(pro(19, new Date(2027, 5, 1).toISOString()), june)).toBe(false);
        expect(listingLimitReached(pro(20, new Date(2027, 4, 1).toISOString()), june)).toBe(false);
        expect(listingLimitReached(pro(20, undefined), june)).toBe(false);
    });
    it('a pro tier without a plan is counted as free', () => {
        expect(listingLimitReached({ subscription: { tier: 'pro', activeListingsCount: 3 } }, june)).toBe(true);
    });
});

describe('distances', () => {
    const before = { address: 'A 1', city: 'Tirana', country: 'Albania', lat: 41.3, lng: 19.8 } as Property;
    const same = { address: 'A 1', city: 'Tirana', country: 'Albania', lat: 41.30005, lng: 19.8 };
    it('a new listing, or a changed address or a pin moved > ~10 m, needs them again', () => {
        expect(placeChanged(null, same)).toBe(true);
        expect(placeChanged(before, same)).toBe(false);
        expect(placeChanged(before, { ...same, address: 'A 2' })).toBe(true);
        expect(placeChanged(before, { ...same, lat: 41.3002 })).toBe(true);
    });
    it('drops "not found" (999 km or more)', () => {
        expect(usableDistances({ distanceToCenter: 1, distanceToSea: 999, distanceToSchool: 998.9, distanceToHospital: 5000 }))
            .toEqual({ distanceToCenter: 1, distanceToSea: undefined, distanceToSchool: 998.9, distanceToHospital: undefined });
    });
});

describe('server refusals', () => {
    it('lists the rejected fields, else the message, else the fallback', () => {
        const err = { message: 'Validation failed', details: { errors: [{ field: 'price', message: 'too low' }, { message: 'other' }, {}] } };
        expect(refusalMessage(err, fieldFailuresOf(err), 'x')).toBe('price: too low\nother');
        expect(refusalMessage({ message: 'Nope' }, [], 'x')).toBe('Nope');
        expect(refusalMessage({}, [], 'Failed to submit listing.')).toBe('Failed to submit listing.');
        expect(fieldFailuresOf({ details: { errors: 'not a list' } })).toEqual([]);
    });
    it('reads the monthly counts only when both are there', () => {
        expect(monthlyLimitCounts({ details: { created: 4, monthlyAllowance: 20 } })).toEqual({ used: 4, limit: 20 });
        expect(monthlyLimitCounts({ details: { monthlyAllowance: 20 } })).toEqual({ used: 20, limit: 20 });
        expect(monthlyLimitCounts({ details: { created: 4 } })).toBeNull();
    });
});

describe('photos and floor plans as sent', () => {
    it('new photos take the uploaded URLs in order; the rest keep theirs', () => {
        const listing = data({ image_tags: [{ index: 1, tag: 'kitchen' }] });
        const sent = listingImageUrls(listing, [img('blob:1', true), img('https://cdn/2'), img('blob:3', true)], [
            { url: 'u1', publicId: 'p1' }, { url: 'u3', publicId: 'p3' },
        ]);
        expect(sent).toEqual([
            { url: 'u1', publicId: 'p1', tag: 'other' },
            { url: 'https://cdn/2', tag: 'kitchen' },
            { url: 'u3', publicId: 'p3', tag: 'other' },
        ]);
    });
    it('floor plans get a default label and lose unsent blob previews', () => {
        const label = (n: number) => `Floor ${n}`;
        expect(listingFloorplanLevels([
            { file, previewUrl: 'blob:a', label: ' ' },
            { file: null, previewUrl: 'https://cdn/b', label: 'Attic' },
            { file: null, previewUrl: 'blob:c', label: 'Lost' },
        ], [{ url: 'https://r2/a' }], label)).toEqual([
            { url: 'https://r2/a', label: 'Floor 1' },
            { url: 'https://cdn/b', label: 'Attic' },
        ]);
    });
});

describe('photo rules', () => {
    it('slots: all fit, some fit, none fit', () => {
        expect(imageSlots(2, 3, 10)).toEqual({ take: 3, full: false, trimmed: false });
        expect(imageSlots(8, 5, 10)).toEqual({ take: 2, full: false, trimmed: true });
        expect(imageSlots(10, 1, 10)).toEqual({ take: 0, full: true, trimmed: false });
    });
    it('tags follow additions, removals and reordering', () => {
        expect(appendedImageTags([{ index: 0, tag: 'kitchen' }], 1, 2))
            .toEqual([{ index: 0, tag: 'kitchen' }, { index: 1, tag: 'other' }, { index: 2, tag: 'other' }]);
        expect(tagsWithoutImage([{ index: 0, tag: 'a' }, { index: 1, tag: 'b' }, { index: 2, tag: 'c' }], 1))
            .toEqual([{ index: 0, tag: 'a' }, { index: 1, tag: 'c' }]);
        const moved = reorderImages([img('a'), img('b'), img('c')], [{ index: 0, tag: 'kitchen' }, { index: 2, tag: 'bedroom' }], 0, 2);
        expect(moved.images.map(i => i.previewUrl)).toEqual(['b', 'c', 'a']);
        expect(moved.tags).toEqual([{ index: 0, tag: 'other' }, { index: 1, tag: 'bedroom' }, { index: 2, tag: 'kitchen' }]);
    });
    it('spots: removing floor 1 drops its spots and moves later floors down', () => {
        const spot = (floor?: number) => ({ x: 1, y: 2, angle: 0, ...(floor ? { floor } : {}) });
        const out = remapPhotoSpots([
            { ...img('a'), floorplanSpot: spot() }, { ...img('b'), floorplanSpot: spot(1) }, { ...img('c'), floorplanSpot: spot(2) }, img('d'),
        ], floorAfterRemoving(1));
        expect(out.map(i => i.floorplanSpot)).toEqual([spot(), undefined, spot(1), undefined]);
        expect(out[1]).not.toHaveProperty('floorplanSpot');
    });
    it('floor plan files: format, then size', () => {
        expect(floorplanFileProblem({ type: 'application/pdf', size: 1 }, false)).toBe('format');
        expect(floorplanFileProblem({ type: 'image/heic', size: 1 }, true)).toBeNull();
        expect(floorplanFileProblem({ type: 'image/png', size: 11 * 1024 * 1024 }, false)).toBe('size');
    });
});

describe('field updates', () => {
    it('a number box left empty stays empty; a rental villa turns daily', () => {
        expect(withPropertyField(data(), 'bedrooms', '', true).bedrooms).toBe('');
        expect(withPropertyField(data(), 'bedrooms', '4', true).bedrooms).toBe(4);
        expect(withPropertyField(data({ listingType: 'rent' }), 'propertyType', 'luxury-villa', false).rentPeriod).toBe('daily');
        expect(withPropertyField(data({ listingType: 'sale', rentPeriod: 'monthly' }), 'propertyType', 'luxury-villa', false).rentPeriod).toBe('monthly');
        expect(withListingType(data({ propertyType: 'luxury-villa' }), 'rent').rentPeriod).toBe('daily');
    });
    it('tags and visit days', () => {
        expect(withImageTag([{ index: 0, tag: 'a' }], 0, 'b')).toEqual([{ index: 0, tag: 'b' }]);
        expect(withImageTag([], 2, 'b')).toEqual([{ index: 2, tag: 'b' }]);
        const visits = { ...initialListingData.visitAvailability, days: [1, 2] };
        expect(withVisitDayToggled(data({ visitAvailability: visits }), 2).visitAvailability.days).toEqual([1]);
        expect(withVisitDayToggled(data({ visitAvailability: visits }), 6).visitAvailability.days).toEqual([1, 2, 6]);
    });
});

describe('seeding from a listing', () => {
    it('reads photo URLs from objects, strings and old previewUrl entries, dropping empties', () => {
        const seed = { images: [{ url: 'a' }, 'b', { previewUrl: 'c' }, { url: '' }] } as unknown as Property;
        expect(imagesFromProperty(seed).map(i => i.previewUrl)).toEqual(['a', 'b', 'c']);
    });
    it('labels floors without a name', () => {
        const seed = { floorplans: [{ url: 'f1', label: '' }, { url: 'f2', label: 'Attic' }] } as unknown as Property;
        expect(floorplansFromProperty(seed, n => `Floor ${n}`).map(f => f.label)).toEqual(['Floor 1', 'Attic']);
    });
});
