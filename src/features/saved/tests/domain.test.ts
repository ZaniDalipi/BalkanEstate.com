import { describe, expect, it } from 'vitest';
import type { Property, SavedSearch } from '@/src/shared/types';
import { isSavedHome, toggledHomes } from '../domain/savedHomes';
import {
  markedSeen, replacedSearch, sortedSearches, toSavedSearch, withSearch, withoutSearch,
} from '../domain/savedSearches';
import { areaView, isInArea, parseSearchArea } from '../domain/searchArea';
import { canUseSearchAlerts } from '../domain/searchAlerts';
import { groupHomesByPlace } from '../domain/groupHomes';
import { exampleSearch } from '../domain/exampleSearch';

const home = (id: string, country = 'Albania', city = 'Tirana') => ({ id, country, city }) as Property;
const search = (id: string, name: string, createdAt: number, lastAccessed: number) =>
  ({ id, name, createdAt, lastAccessed, filters: {}, drawnBoundsJSON: null }) as unknown as SavedSearch;

describe('saved homes', () => {
  it('knows whether a home is saved', () => {
    expect(isSavedHome([home('a')], 'a')).toBe(true);
    expect(isSavedHome([home('a')], 'b')).toBe(false);
    expect(isSavedHome(undefined, 'a')).toBe(false);
    expect(isSavedHome([home('a')], undefined)).toBe(false);
  });

  it('adds a new home in front and removes a saved one', () => {
    const list = [home('a')];
    expect(toggledHomes(list, home('b')).map(h => h.id)).toEqual(['b', 'a']);
    expect(toggledHomes(list, home('a'))).toEqual([]);
  });

  it('groups by country, then city, in the order saved', () => {
    const grouped = groupHomesByPlace([home('1'), home('2', 'Serbia', 'Belgrade'), home('3')]);
    expect(Object.keys(grouped)).toEqual(['Albania', 'Serbia']);
    expect(grouped.Albania.Tirana.map(h => h.id)).toEqual(['1', '3']);
  });
});

describe('saved searches', () => {
  it('maps an API row, defaulting alerts to on and instant', () => {
    const s = toSavedSearch({
      _id: 'x', name: 'N', filters: {} as SavedSearch['filters'], drawnBoundsJSON: null,
      createdAt: '2026-01-01T00:00:00Z', lastAccessed: '2026-01-02T00:00:00Z',
    });
    expect(s).toMatchObject({ id: 'x', seenPropertyIds: [], alertsEnabled: true, alertFrequency: 'instant' });
    expect(s.createdAt).toBe(Date.parse('2026-01-01T00:00:00Z'));
    expect(toSavedSearch({ ...s, id: 'y', alertsEnabled: false, alertFrequency: 'weekly', createdAt: 0, lastAccessed: 0 }))
      .toMatchObject({ id: 'y', alertsEnabled: false, alertFrequency: 'weekly' });
  });

  it('adds, replaces and removes', () => {
    const a = search('a', 'A', 1, 1);
    const b = search('b', 'B', 2, 2);
    expect(withSearch([a], b).map(s => s.id)).toEqual(['b', 'a']);
    expect(replacedSearch([a, b], { ...a, name: 'Z' })[0].name).toBe('Z');
    expect(withoutSearch([a, b], 'a').map(s => s.id)).toEqual(['b']);
  });

  it('marks one search seen now, keeping the old ids when none are given', () => {
    const a = { ...search('a', 'A', 1, 1), seenPropertyIds: ['p0'] };
    const [opened] = markedSeen([a], 'a', ['p1'], 99);
    expect(opened).toMatchObject({ lastAccessed: 99, seenPropertyIds: ['p1'] });
    expect(markedSeen([a], 'a', undefined, 5)[0].seenPropertyIds).toEqual(['p0']);
    expect(markedSeen([a], 'other', ['p1'], 5)[0]).toBe(a);
  });

  it('sorts the valid searches by created, opened or name', () => {
    const list = [search('a', 'Beta', 1, 3), search('b', 'Alpha', 2, 1), search('', 'Broken', 9, 9)];
    expect(sortedSearches(list, 'createdAt').map(s => s.id)).toEqual(['b', 'a']);
    expect(sortedSearches(list, 'lastAccessed').map(s => s.id)).toEqual(['a', 'b']);
    expect(sortedSearches(list, 'name').map(s => s.name)).toEqual(['Alpha', 'Beta']);
  });

  it('builds the local example search', () => {
    expect(exampleSearch('Example', 7)).toMatchObject({
      id: 'ss-example', name: 'Example', createdAt: 7, lastAccessed: 7,
      filters: { query: 'Belgrade', maxPrice: 400000, listingType: 'sale' },
    });
  });
});

describe('search area', () => {
  const area = { _southWest: { lat: 41, lng: 19 }, _northEast: { lat: 42, lng: 20 } };
  const decode = (t: string) => t.replace(/&quot;/g, '"');

  it('reads the area from JSON, encoded JSON or an object', () => {
    expect(parseSearchArea(JSON.stringify(area), decode)).toEqual(area);
    expect(parseSearchArea(JSON.stringify(area).replace(/"/g, '&quot;'), decode)).toEqual(area);
    expect(parseSearchArea(area, decode)).toEqual(area);
  });

  it('gives null for nothing or broken data', () => {
    for (const raw of [null, '', 'null', 'undefined', '{bad', '{"_southWest":{"lat":1}}', 42]) {
      expect(parseSearchArea(raw, decode)).toBeNull();
    }
  });

  it('tests points with the edges included, whichever corner came first', () => {
    const flipped = { _southWest: area._northEast, _northEast: area._southWest };
    expect(isInArea(area, 41.5, 19.5)).toBe(true);
    expect(isInArea(area, 42, 20)).toBe(true);
    expect(isInArea(flipped, 41.5, 19.5)).toBe(true);
    expect(isInArea(area, 43, 19.5)).toBe(false);
  });

  it('centres the map on the area, one zoom level out', () => {
    expect(areaView(area)).toEqual({ center: [41.5, 19.5], zoom: 8 });
    expect(areaView({ _southWest: { lat: 41, lng: 19 }, _northEast: { lat: 41.01, lng: 19.01 } }).zoom).toBe(13);
    expect(areaView({ _southWest: { lat: 30, lng: 10 }, _northEast: { lat: 40, lng: 20 } }).zoom).toBe(6);
  });
});

describe('search alerts', () => {
  it('needs a buyer plan or higher that is still running', () => {
    expect(canUseSearchAlerts(null)).toBe(false);
    expect(canUseSearchAlerts({ subscription: { tier: 'buyer', status: 'active' } })).toBe(true);
    expect(canUseSearchAlerts({ subscription: { tier: 'pro', status: 'pending_cancellation' } })).toBe(true);
    expect(canUseSearchAlerts({ subscription: { tier: 'free', status: 'active' } })).toBe(false);
    expect(canUseSearchAlerts({ subscription: { tier: 'buyer', status: 'expired' } })).toBe(false);
  });

  it('falls back to the legacy subscription fields', () => {
    expect(canUseSearchAlerts({ isSubscribed: true, subscriptionPlan: 'pro' })).toBe(true);
    expect(canUseSearchAlerts({ isSubscribed: true, subscriptionPlan: 'pro', subscriptionStatus: 'grace' })).toBe(true);
    expect(canUseSearchAlerts({ isSubscribed: true, subscriptionPlan: 'pro', subscriptionStatus: 'canceled' })).toBe(false);
    expect(canUseSearchAlerts({ isSubscribed: false, subscriptionPlan: 'pro' })).toBe(false);
  });
});
