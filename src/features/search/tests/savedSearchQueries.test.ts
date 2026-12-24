/**
 * What the page asks the database for, on the examples the server's saved
 * searches are held to as well (backend/src/modules/savedSearches/__tests__),
 * so an alert is never about other listings than the page shows.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest } from '@/src/infrastructure/api';
import { initialFilters, type Filters } from '@/src/shared/types/models';
import { fetchSearchListings } from '../presentation/queries/searchListingsQuery';
import { databaseText, searchedText, serverSearchFilters } from '../domain/databaseSearch';
import { areaTarget } from '../domain/frameSearch';
import EXAMPLES from './savedSearchQueries.json';

vi.mock('@/src/infrastructure/api', async (original) => ({ ...(await original<object>()), apiRequest: vi.fn(async () => ({ properties: [] })) }));

describe('the page asks what a saved search asks', () => {
    afterEach(() => vi.clearAllMocks());

    it.each(EXAMPLES)('$name', async ({ filters, query }) => {
        const criteria = { ...initialFilters, ...filters } as Filters;
        await fetchSearchListings({ filters: serverSearchFilters(criteria), text: databaseText(criteria.query), limit: 1 });
        const params = new URL(vi.mocked(apiRequest).mock.lastCall![0], 'http://x').searchParams;
        // How many, in which order and with a count or not: no matter to what matches.
        ['limit', 'count', 'sortBy'].forEach((name) => params.delete(name));
        const asked = Object.fromEntries([...params.keys()].map((key) => [key, key === 'features' ? params.getAll(key) : params.get(key)]));
        expect(asked).toEqual(query);
    });
});

describe('searchedText', () => {
    it.each([
        ['Novi Sad', 'Novi Sad'],
        ['3 bed villa in Budva', 'in Budva'],
        ['3 bed villa', ''],
        ['"sea view" Budva -land', 'Budva "sea view" -land'],
    ])('%s → %s', (typed, searched) => expect(searchedText(typed)).toBe(searched));
});

describe('areaTarget', () => {
    it('shows the whole area, a country as well as a street', () => {
        const area = (s: number, w: number, n: number, e: number) => JSON.stringify({ _southWest: { lat: s, lng: w }, _northEast: { lat: n, lng: e } });
        expect(areaTarget(area(41, 19, 43, 21))).toEqual({ center: [42, 20], zoom: 7 });
        expect(areaTarget(area(42.28, 18.83, 42.29, 18.84))?.zoom).toBe(15);
        expect(areaTarget(null)).toBeNull();
    });
});
