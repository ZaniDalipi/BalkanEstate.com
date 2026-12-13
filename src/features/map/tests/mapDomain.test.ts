import { describe, expect, it } from 'vitest';
import { extraParcelEntries, featuresFromGml, parcelFields } from '../domain/cadastreParcel';
import { generateGrid, GRID_SIZE, roundBounds, weatherPointsFrom } from '../domain/weatherGrid';
import { escapeHtml, nearbyPoiQuery, nearbyPoisFrom, NEARBY_POI_CATEGORIES, poiCategoryKey } from '../domain/nearbyPois';
import { cardinalKey, cardinalShortKey, orientationToBearing } from '../domain/compass';
import {
  calculateDistance, calculatePolygonArea, calculateTotalDistance, formatMeasureArea, formatMeasureDistance,
} from '../domain/measureMath';

describe('cadastreParcel', () => {
  it('reads the first known name of each field', () => {
    expect(parcelFields({ inspireId: 'X1', fid: 'F9', AREA: 512, NAME: 'Lot', KO_NAME: 'Centar' })).toEqual({
      parcelId: 'X1', area: '512', label: 'Lot', municipality: 'Centar',
    });
  });

  it('falls back to fid, and to empty text when nothing is known', () => {
    expect(parcelFields({ fid: 'F9' }).parcelId).toBe('F9');
    expect(parcelFields({})).toEqual({ parcelId: '', area: '', label: '', municipality: '' });
  });

  it('lists up to six other properties, without the ones already shown', () => {
    const props = { id: 1, area: 2, bbox: [], geometry: {}, a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7 };
    expect(extraParcelEntries(props).map(([k]) => k)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('reads a parcel from a GML answer, and nothing from an empty one', () => {
    const gml = '<x gml:id="P-17"><areaValue>340.5</areaValue><municipality>Budva</municipality></x>';
    expect(featuresFromGml(gml)).toEqual([{ properties: { id: 'P-17', area: '340.5', municipality: 'Budva' } }]);
    expect(featuresFromGml('<wfs numberReturned="0"/>')).toEqual([]);
    expect(featuresFromGml('<x><label>only a label</label></x>')).toEqual([]);
  });
});

describe('weatherGrid', () => {
  const bounds = { north: 43, south: 42, east: 21, west: 20 };

  it('spreads GRID_SIZE² points inside the bounds', () => {
    const { lats, lngs } = generateGrid(bounds);
    expect(lats).toHaveLength(GRID_SIZE * GRID_SIZE);
    expect(lngs).toHaveLength(GRID_SIZE * GRID_SIZE);
    expect(Math.min(...lats)).toBeGreaterThan(42);
    expect(Math.max(...lngs)).toBeLessThan(21);
  });

  it('rounds bounds to one decimal for the cache key', () => {
    expect(roundBounds({ north: 43.04, south: 41.96, east: 21.25, west: 20 })).toBe('43.0,42.0,21.3,20.0');
  });

  it('maps an Open-Meteo answer (array or single) onto the grid, skipping places without data', () => {
    const lats = [1, 2];
    const lngs = [3, 4];
    expect(weatherPointsFrom([{ current: { temperature_2m: 20 } }, {}], lats, lngs)).toEqual([
      { lat: 1, lng: 3, temperature: 20, windSpeed: undefined, windDirection: undefined },
    ]);
    expect(weatherPointsFrom({ current: { wind_speed_10m: 5, wind_direction_10m: 90 } }, lats, lngs)).toEqual([
      { lat: 1, lng: 3, temperature: undefined, windSpeed: 5, windDirection: 90 },
    ]);
  });
});

describe('nearbyPois', () => {
  it('asks Overpass for places within 800 m', () => {
    expect(nearbyPoiQuery(42.5, 19.3)).toContain('(around:800,42.5,19.3)');
  });

  it('puts a place in its category, or none', () => {
    expect(poiCategoryKey({ amenity: 'doctors' })).toBe('clinic');
    expect(poiCategoryKey({ leisure: 'fitness_centre' })).toBe('gym');
    expect(poiCategoryKey({ railway: 'station' })).toBe('train_station');
    expect(poiCategoryKey({ public_transport: 'stop_position' })).toBe('bus_station');
    expect(poiCategoryKey({ amenity: 'fountain' })).toBe('');
    expect(poiCategoryKey(undefined)).toBe('');
  });

  it('keeps named, categorised places once each, with their distance', () => {
    const pois = nearbyPoisFrom([
      { lat: 42.501, lon: 19.3, tags: { name: 'Café <One>', amenity: 'cafe' } },
      { lat: 42.5011, lon: 19.3001, tags: { name: 'Café <One>', amenity: 'cafe' } }, // same place again
      { center: { lat: 42.5, lon: 19.301 }, tags: { name: 'Park', leisure: 'park' } }, // a way
      { lat: 42.5, lon: 19.3, tags: { amenity: 'school' } }, // unnamed
      { lat: 42.5, lon: 19.3, tags: { name: 'Fountain', amenity: 'fountain' } }, // no category
    ], 42.5, 19.3);
    expect(pois.map((p) => p.name)).toEqual(['Café &lt;One&gt;', 'Park']);
    expect(pois[0].category).toBe(NEARBY_POI_CATEGORIES.cafe);
    expect(pois[0].dist).toBe(111);
  });

  it('escapes HTML', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  });
});

describe('compass', () => {
  it('names the nearest of the eight directions', () => {
    expect(cardinalKey(0)).toBe('North');
    expect(cardinalKey(130)).toBe('Southeast');
    expect(cardinalKey(350)).toBe('North');
    expect(cardinalShortKey(270)).toBe('W');
  });

  it('turns an orientation key into a bearing', () => {
    expect(orientationToBearing('southWest')).toBe(225);
    expect(orientationToBearing('unknown')).toBe(0);
  });
});

describe('measureMath', () => {
  const a = { lat: 0, lng: 0 };
  const b = { lat: 0, lng: 1 };

  it('measures distances on the sphere', () => {
    expect(calculateDistance(a, b)).toBeCloseTo(111195, -1);
    expect(calculateTotalDistance([a, b, a])).toBeCloseTo(2 * 111195, -1);
    expect(calculateTotalDistance([a])).toBe(0);
  });

  it('measures a polygon area, and none for fewer than three points', () => {
    const square = [{ lat: 0, lng: 0 }, { lat: 0, lng: 0.001 }, { lat: 0.001, lng: 0.001 }, { lat: 0.001, lng: 0 }];
    expect(calculatePolygonArea(square)).toBeCloseTo(12364, -1);
    expect(calculatePolygonArea([a, b])).toBe(0);
  });

  it('labels distances and areas in sensible units', () => {
    expect(formatMeasureDistance(950)).toBe('950.0 m');
    expect(formatMeasureDistance(2500)).toBe('2.50 km');
    expect(formatMeasureArea(500)).toBe('500.0 m²');
    expect(formatMeasureArea(25000)).toBe('2.50 ha');
    expect(formatMeasureArea(5000000)).toBe('5.00 km²');
  });
});
