import { describe, expect, it } from 'vitest';
import L from 'leaflet';
import type { Property } from '@/types';
import { initialFilters } from '@/types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { boxCentre, boxFromCorners, parseBoundsJSON, serializeBounds, serializeBox } from '../domain/mapBounds';
import { countryBox, countryFlyTarget, countryName } from '../domain/countryTargets';
import { filtersFromUrl, readSearchUrl, urlCityLookup } from '../domain/searchUrl';
import { isFormSearchActive, newSavedSearch, saveSource } from '../domain/savedSearchDraft';
import { narrowToMapView } from '../domain/mapList';

describe('mapBounds', () => {
  it('writes the same JSON as from Leaflet bounds, and reads it back', () => {
    const leaflet = L.latLngBounds([41.2, 19.7], [41.4, 19.9]);
    const json = serializeBounds(leaflet);
    expect(json).toBe('{"_southWest":{"lat":41.2,"lng":19.7},"_northEast":{"lat":41.4,"lng":19.9}}');
    const box = parseBoundsJSON(json)!;
    expect(serializeBox(box)).toBe(json);
    expect(boxCentre(box)).toEqual({ lat: leaflet.getCenter().lat, lng: leaflet.getCenter().lng });
  });

  it('orders corners as Leaflet does, whichever way round they come', () => {
    expect(boxFromCorners([42, 20], [41, 19])).toEqual({ sw: { lat: 41, lng: 19 }, ne: { lat: 42, lng: 20 } });
    expect(parseBoundsJSON('{"_southWest":{"lat":42,"lng":20},"_northEast":{"lat":41,"lng":19}}'))
      .toEqual({ sw: { lat: 41, lng: 19 }, ne: { lat: 42, lng: 20 } });
  });

  it.each([null, '', 'not json', 'null', '{}', '{"_southWest":{"lat":1},"_northEast":{"lat":2,"lng":3}}'])(
    'reads %j as no area', (json) => {
      expect(parseBoundsJSON(json)).toBeNull();
    });
});

describe('countryTargets', () => {
  it('a listed country: its centre and zoom, its box and name', () => {
    const al = BALKAN_COUNTRIES.albania;
    expect(countryFlyTarget('albania')).toEqual({ center: al.center, zoom: al.zoom });
    expect(serializeBox(countryBox('albania')!)).toBe(serializeBounds(L.latLngBounds(al.bounds[0], al.bounds[1])));
    expect(countryName('albania')).toBe(al.name);
  });

  it('an unknown key: nothing to fly to, and its own name', () => {
    expect(countryFlyTarget('atlantis')).toBeNull();
    expect(countryBox('atlantis')).toBeNull();
    expect(countryName('atlantis')).toBe('atlantis');
  });
});

describe('searchUrl', () => {
  it('a point, with zoom 18 unless given; a point wins over a place', () => {
    expect(readSearchUrl('?lat=41.3&lng=19.8&city=Tirana')).toEqual({ kind: 'point', lat: 41.3, lng: 19.8, zoom: 18 });
    expect(readSearchUrl('?lat=41.3&lng=19.8&zoom=15')).toEqual({ kind: 'point', lat: 41.3, lng: 19.8, zoom: 15 });
  });

  it('a point that is not a number is ignored', () => {
    expect(readSearchUrl('?lat=north&lng=19.8&city=Tirana')).toBeNull();
  });

  it('a place: city (or q), country normalised, a known type only', () => {
    expect(readSearchUrl('?q=Durres&country=North%20Macedonia&propertyType=apartment'))
      .toEqual({ kind: 'place', city: 'Durres', country: 'north-macedonia', propertyType: 'apartment' });
    expect(readSearchUrl('?propertyType=castle')).toEqual({ kind: 'place', city: null, country: null, propertyType: null });
    expect(readSearchUrl('')).toBeNull();
  });

  it('applies the place to the filters, and builds the city lookup', () => {
    const intent = { kind: 'place' as const, city: 'Budva', country: 'montenegro', propertyType: null };
    expect(filtersFromUrl(initialFilters, intent)).toEqual({ ...initialFilters, query: 'Budva', country: 'montenegro' });
    expect(urlCityLookup(intent)).toEqual({ query: 'Budva, Montenegro', zoom: 12 });
    expect(urlCityLookup({ ...intent, country: null })).toEqual({ query: 'Budva', zoom: 13 });
    expect(urlCityLookup({ ...intent, city: null })).toBeNull();
  });
});

describe('savedSearchDraft', () => {
  it('drawn area first, then the form, then the view, else nothing', () => {
    const form = { ...initialFilters, beds: 2 };
    expect(saveSource(true, form, true)).toBe('drawn');
    expect(saveSource(false, form, true)).toBe('form');
    expect(saveSource(false, initialFilters, true)).toBe('view');
    expect(saveSource(false, initialFilters, false)).toBeNull();
  });

  it('sort and country alone are not a form search', () => {
    expect(isFormSearchActive({ ...initialFilters, sortBy: 'price_asc', country: 'albania' })).toBe(false);
    expect(isFormSearchActive({ ...initialFilters, query: '  ' })).toBe(false);
    expect(isFormSearchActive({ ...initialFilters, sellerType: 'agent' })).toBe(true);
  });

  it('a new search is created and opened now, with nothing seen', () => {
    expect(newSavedSearch({ name: 'Tirana', filters: initialFilters, drawnBoundsJSON: null }, 5)).toEqual({
      id: 'ss-5', name: 'Tirana', filters: initialFilters, drawnBoundsJSON: null, createdAt: 5, lastAccessed: 5, seenPropertyIds: [],
    });
  });
});

describe('narrowToMapView showAll', () => {
  const home = (id: string, lat: number, lng: number) => ({ id, lat, lng }) as Property;
  const inView = home('in', 41.3, 19.8);
  const outside = home('out', 45, 15);
  const view = L.latLngBounds([41.2, 19.7], [41.4, 19.9]);

  it('lists every match instead of the view', () => {
    const r = narrowToMapView({ properties: [inView, outside], drawnBounds: null, mapBounds: view, ready: true, showAll: true });
    expect(r.listProperties.map(p => p.id)).toEqual(['in', 'out']);
    expect(r.outOfArea).toBeNull();
  });

  it('a drawn area with homes in it still wins', () => {
    const drawn = L.latLngBounds([44, 14], [46, 16]);
    const r = narrowToMapView({ properties: [inView, outside], drawnBounds: drawn, mapBounds: view, ready: true, showAll: true });
    expect(r.listProperties.map(p => p.id)).toEqual(['out']);
  });

  it('takes plain area objects as well as Leaflet bounds', () => {
    const area = { contains: ([lat]: [number, number]) => lat < 42, getCenter: () => ({ lat: 41.3, lng: 19.8 }) };
    const r = narrowToMapView({ properties: [inView, outside], drawnBounds: null, mapBounds: area, ready: true });
    expect(r.listProperties.map(p => p.id)).toEqual(['in']);
  });
});
