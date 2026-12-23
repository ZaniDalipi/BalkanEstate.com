import { describe, expect, it } from 'vitest';
import L from 'leaflet';
import { boxCentre, boxFromCorners, parseBoundsJSON, serializeBounds, serializeBox } from '../domain/mapBounds';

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
