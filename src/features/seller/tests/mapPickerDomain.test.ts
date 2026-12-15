import { describe, it, expect } from 'vitest';
import { followZoom, geolocationMessageKey, latLngLabel, pinFollow, popupAddress } from '../domain/mapPicker';

describe('map picker rules', () => {
    it('shortens a long address to 60 characters and an ellipsis', () => {
        expect(popupAddress('Skopje')).toBe('Skopje');
        expect(popupAddress('a'.repeat(60))).toBe('a'.repeat(60));
        expect(popupAddress('a'.repeat(61))).toBe(`${'a'.repeat(60)}…`);
    });

    it('labels a position to six decimals', () => {
        expect(latLngLabel(41.5, 21)).toBe('Lat: 41.500000, Lng: 21.000000');
    });

    it('flies past 500 m, pans past 100 m, jumps otherwise', () => {
        expect(pinFollow(501)).toEqual({ kind: 'fly', popupDelayMs: 900 });
        expect(pinFollow(500)).toEqual({ kind: 'pan', popupDelayMs: 550 });
        expect(pinFollow(101)).toEqual({ kind: 'pan', popupDelayMs: 550 });
        expect(pinFollow(100)).toEqual({ kind: 'jump', popupDelayMs: 0 });
    });

    it('lands a long fly at street level or closer', () => {
        expect(followZoom(10)).toBe(15);
        expect(followZoom(17)).toBe(17);
    });

    it('explains each geolocation error code', () => {
        expect(geolocationMessageKey(1)).toBe('search:map.locationPermissionDenied');
        expect(geolocationMessageKey(2)).toBe('search:map.locationUnavailable');
        expect(geolocationMessageKey(3)).toBe('search:map.locationTimeout');
        expect(geolocationMessageKey(0)).toBe('search:map.locationError');
    });
});
