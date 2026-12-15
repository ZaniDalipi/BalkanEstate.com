import { describe, it, expect } from 'vitest';
import {
    dedupeSuggestions, finalSuggestions, fromGeocoderRow, fromPrediction, labelContext,
    needsGeocoder, storedLocation, suggestionAddress, type LocationSuggestion,
} from '@/src/features/seller/domain/locationSuggestions';

const s = (title: string, extra: Partial<LocationSuggestion> = {}): LocationSuggestion =>
    ({ id: title, title, subtitle: '', source: 'local', ...extra });

describe('locationSuggestions domain', () => {
    it('drops an empty city or country from the label context', () => {
        expect(labelContext('', 'Albania')).toEqual({ city: undefined, country: 'Albania' });
    });

    it('brings the geocoder in below 4 results, from 3 characters', () => {
        expect(needsGeocoder(3, 'abc')).toBe(true);
        expect(needsGeocoder(4, 'abc')).toBe(false);
        expect(needsGeocoder(0, 'ab')).toBe(false);
    });

    it('keeps same-named places only when both have coordinates more than 5 km apart', () => {
        const near = dedupeSuggestions([s('Zaton', { lat: 42.69, lng: 18.04 }), s('zaton', { lat: 42.70, lng: 18.05 })]);
        expect(near).toHaveLength(1);
        const far = dedupeSuggestions([s('Zaton', { lat: 42.69, lng: 18.04 }), s('Zaton', { id: 'b', lat: 43.79, lng: 15.84 })]);
        expect(far).toHaveLength(2);
        expect(dedupeSuggestions([s('Zaton', { lat: 1, lng: 1 }), s('Zaton', { id: 'g' })])).toHaveLength(1);
    });

    it('caps the final list at 8', () => {
        expect(finalSuggestions(Array.from({ length: 12 }, (_, i) => s(`P${i}`)))).toHaveLength(8);
    });

    it('labels a prediction from its own city and country line', () => {
        const g = fromPrediction({ placeId: 'x', title: 'Palasë', subtitle: 'Himarë, Albania' }, labelContext());
        expect(g).toMatchObject({ id: 'google:x', source: 'google', placeId: 'x', title: 'Palasë' });
        expect(g.subtitle).toContain('Albania');
    });

    it('drops geocoder rows without coordinates or outside the covered countries', () => {
        const row = { place_id: 1, lat: '40.1', lon: '19.7', address: { village: 'Qeparo', country: 'Albania', country_code: 'al' } };
        expect(fromGeocoderRow(row, null, labelContext())).toMatchObject({ id: 'osm:1', lat: 40.1, lng: 19.7, distanceKm: undefined });
        expect(fromGeocoderRow({ ...row, lat: 'n/a' }, null, labelContext())).toBeNull();
        expect(fromGeocoderRow({ ...row, address: { ...row.address, country_code: 'it' } }, null, labelContext())).toBeNull();
    });

    it('stores the suggestion label as the address', () => {
        expect(suggestionAddress(s('Himarë', { subtitle: 'Vlorë, Albania' }))).toBe('Himarë, Vlorë, Albania');
        expect(storedLocation(s('Here', { lat: 1, lng: 2 }))).toEqual({ lat: 1, lng: 2, address: 'Here' });
        expect(storedLocation(s('Here'))).toBeNull();
    });
});
