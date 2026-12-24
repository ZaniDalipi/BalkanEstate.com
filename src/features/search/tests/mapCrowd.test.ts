import { describe, expect, it } from 'vitest';
import { initialFilters } from '@/src/shared/types/models';
import { serverSearchFilters } from '../domain/databaseSearch';
import { canBeCounted, countableText, countWithin, crowdQuestion, zoomForArea, type CrowdFacts } from '../domain/mapCrowd';

const facts = (over: Partial<CrowdFacts>): CrowdFacts => ({ query: '', isTextRelaxed: false, inView: 500, named: 0, zoom: 8, ...over });

describe('crowdQuestion', () => {
    it('counts only a view that may hold more than was loaded', () => {
        expect(crowdQuestion(facts({}))).toEqual({ text: null });
        expect(crowdQuestion(facts({ inView: 499 }))).toBeNull();
    });

    it('leaves street level to the map, which draws every home', () => {
        expect(crowdQuestion(facts({ zoom: 15.4 }))).not.toBeNull();
        expect(crowdQuestion(facts({ zoom: 16 }))).toBeNull();
    });

    it('counts typed text only when it names more than was loaded', () => {
        expect(crowdQuestion(facts({ query: 'Durres', named: 200 }))).toEqual({ text: '"Durres"' });
        expect(crowdQuestion(facts({ query: 'Durres', named: 12 }))).toBeNull();
        expect(crowdQuestion(facts({ query: 'Some address 5', isTextRelaxed: true }))).toEqual({ text: null });
    });

    it('never counts what only the page can check', () => {
        expect(countableText('durres -land')).toBeNull();
        expect(canBeCounted('"sea view"', 8)).toBe(false);
        expect(canBeCounted('', null)).toBe(true);
    });

    it('takes a country typed on its own as the country', () => {
        expect(countableText('Albania')).toEqual({ text: null });
        expect(serverSearchFilters({ ...initialFilters, query: 'albania ' }).country).toBe('albania');
        expect(serverSearchFilters({ ...initialFilters, query: 'albania', country: 'serbia' }).country).toBe('serbia');
        expect(serverSearchFilters({ ...initialFilters, query: 'Tirana, Albania' }).country).toBe('any');
    });
});

describe('counting', () => {
    it('adds up the bubbles and pins inside the view', () => {
        const at = (lat: number, count: number) => ({ lat, lng: 19, count, south: lat, north: lat, west: 19, east: 19 });
        expect(countWithin([at(41, 40), at(50, 7)], [{ lat: 41, lng: 19 }, { lat: 50, lng: 19 }], ({ lat }) => lat < 45)).toBe(41);
    });

    it('guesses the zoom from the size of the view', () => {
        expect(zoomForArea({ south: 40, west: 19, north: 42, east: 22 })).toBe(9);
        expect(zoomForArea({ south: 41, west: 19, north: 41.001, east: 19.001 })).toBe(15);
    });
});
