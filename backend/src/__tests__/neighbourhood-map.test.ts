/**
 * Neighbourhood map from OpenStreetMap
 *
 * Most Balkan neighbourhoods are mapped only as a point. Before this, those
 * cities fell back to a hand-typed list cut into straight wedges that ran
 * into the sea (Vlorë). These cover how points become shapes, and how the
 * list behind the map is built from the same data.
 */

import { overpassToPlaces } from '../modules/geo/domain/neighbourhoods/overpassToPlaces';
import { selectNeighbourhoodPlaces } from '../modules/geo/domain/neighbourhoods/selectNeighbourhoodPlaces';
import { buildNeighbourhoodShapes } from '../modules/geo/domain/neighbourhoods/neighbourhoodShapes';
import { buildBuiltUpMask } from '../modules/geo/domain/neighbourhoods/builtUpMask';
import { shapesToFeatures } from '../modules/geo/domain/neighbourhoods/shapesToFeatures';
import { neighbourhoodsFromFeatures, wikipediaUrl } from '../modules/geo/domain/neighbourhoods/neighbourhoodList';
import { areaContains } from '../modules/geo/domain/neighbourhoods/planarGeometry';
import { voronoiCells } from '../modules/geo/domain/neighbourhoods/voronoiCells';
import type { OverpassElement } from '../modules/geo/domain/neighbourhoods/overpassToGeoJSON';
import type { AreaGeometry, NeighbourhoodPlace, PolygonCoords } from '../modules/geo/domain/neighbourhoods/types';

const centre = { lat: 40.46, lng: 19.49 };

const node = (id: number, name: string, place: string, lat: number, lon: number, extra: Record<string, string> = {}): OverpassElement => ({
  type: 'node', id, lat, lon, tags: { name, place, ...extra },
});

const square = (lng: number, lat: number, size: number): PolygonCoords => [[
  [lng, lat], [lng + size, lat], [lng + size, lat + size], [lng, lat + size], [lng, lat],
]];

const closedWay = (id: number, name: string, place: string, lng: number, lat: number, size: number): OverpassElement => ({
  type: 'way',
  id,
  tags: { name, place },
  geometry: square(lng, lat, size)[0].map(([x, y]) => ({ lon: x, lat: y })),
});

const point = (name: string, lat: number, lng: number, tier: 0 | 1 | 2 = 2): NeighbourhoodPlace => ({
  osmType: 'node', osmId: Math.round(lat * 1e5 + lng * 10), name, nameEn: null,
  kind: tier === 0 ? 'suburb' : 'neighbourhood', tier,
  center: { lat, lng }, area: null, wikipedia: null, wikidata: null,
});

describe('overpassToPlaces', () => {
  it('reads point-only neighbourhoods, not just mapped areas', () => {
    const places = overpassToPlaces([
      node(1, 'Lagjja Pavarësia', 'neighbourhood', 40.46, 19.49),
      closedWay(2, 'Skelë', 'suburb', 19.47, 40.44, 0.01),
      node(3, 'Kaninë', 'village', 40.44, 19.52), // a village is not a part of the city
    ]);

    expect(places.map(p => p.name)).toEqual(['Lagjja Pavarësia', 'Skelë']);
    expect(places[0].area).toBeNull();
    expect(places[1].area?.type).toBe('Polygon');
  });

  it('keeps the pages OSM ties to the place', () => {
    const [place] = overpassToPlaces([
      node(1, 'Blloku', 'neighbourhood', 41.32, 19.81, { wikipedia: 'sq:Blloku', wikidata: 'Q1813706' }),
    ]);

    expect(place.wikipedia).toBe('sq:Blloku');
    expect(place.wikidata).toBe('Q1813706');
  });
});

describe('selectNeighbourhoodPlaces', () => {
  it('uses the coarsest level that gives a readable map', () => {
    const selected = selectNeighbourhoodPlaces([
      point('North', 40.47, 19.49, 0),
      point('South', 40.45, 19.49, 0),
      point('East', 40.46, 19.50, 0),
      point('Tiny Block', 40.461, 19.491, 2),
    ], centre);

    expect(selected.map(p => p.name).sort()).toEqual(['East', 'North', 'South']);
  });

  it('adds finer places when coarse ones are too few', () => {
    const selected = selectNeighbourhoodPlaces([
      point('Suburb', 40.47, 19.49, 0),
      point('Lagjja 1', 40.45, 19.49, 2),
      point('Lagjja 2', 40.46, 19.50, 2),
    ], centre);

    expect(selected).toHaveLength(3);
  });

  it('keeps one entry when a name is mapped both as a point and an area', () => {
    const area: AreaGeometry = { type: 'Polygon', coordinates: square(19.48, 40.45, 0.01) };
    const selected = selectNeighbourhoodPlaces([
      point('Skelë', 40.455, 19.485),
      { ...point('Skele', 40.455, 19.485), osmType: 'way', area },
      point('Other', 40.47, 19.50),
      point('Third', 40.44, 19.47),
    ], centre);

    const skele = selected.filter(p => p.name.startsWith('Skel'));
    expect(skele).toHaveLength(1);
    expect(skele[0].area).not.toBeNull();
  });

  it('drops a finer place that sits inside a chosen coarser area', () => {
    const area: AreaGeometry = { type: 'Polygon', coordinates: square(19.48, 40.45, 0.02) };
    const selected = selectNeighbourhoodPlaces([
      { ...point('Big Suburb', 40.46, 19.49, 0), osmType: 'relation', area },
      point('Inside', 40.46, 19.49),
      point('Outside A', 40.50, 19.55),
      point('Outside B', 40.40, 19.40),
    ], centre);

    expect(selected.map(p => p.name)).not.toContain('Inside');
    expect(selected.map(p => p.name)).toContain('Outside A');
  });
});

describe('voronoiCells', () => {
  it('gives each site the ground nearest to it', () => {
    const cells = voronoiCells(
      [{ lat: 0, lng: 0 }, { lat: 0, lng: 1 }],
      { minLng: -1, maxLng: 2, minLat: -1, maxLat: 1 },
    );
    const left: AreaGeometry = { type: 'Polygon', coordinates: [cells[0]!] };

    expect(areaContains(left, { lat: 0, lng: 0.4 })).toBe(true);
    expect(areaContains(left, { lat: 0, lng: 0.6 })).toBe(false);
  });
});

describe('buildNeighbourhoodShapes', () => {
  // Land is the eastern half; the sea is west of lng 19.48.
  const land = buildBuiltUpMask([square(19.48, 40.43, 0.06)]);
  const places = [
    point('Coast', 40.46, 19.481),
    point('Inland', 40.46, 19.50),
    point('Hill', 40.44, 19.50),
  ];

  it('keeps derived shapes on land — nothing spills into the sea', () => {
    const shapes = buildNeighbourhoodShapes(places, land);
    const coast = shapes.find(s => s.place.name === 'Coast')!;

    expect(coast.approximate).toBe(true);
    expect(areaContains(coast.geometry, { lat: 40.46, lng: 19.485 })).toBe(true);
    expect(areaContains(coast.geometry, { lat: 40.46, lng: 19.475 })).toBe(false);
  });

  it('never lets two neighbourhoods claim the same ground', () => {
    const shapes = buildNeighbourhoodShapes(places, land);
    const probe = { lat: 40.455, lng: 19.495 };

    expect(shapes.filter(s => areaContains(s.geometry, probe))).toHaveLength(1);
  });

  it('draws a mapped area exactly, and keeps derived shapes out of it', () => {
    const area: AreaGeometry = { type: 'Polygon', coordinates: square(19.495, 40.455, 0.01) };
    const shapes = buildNeighbourhoodShapes([
      { ...point('Mapped', 40.46, 19.50), osmType: 'way', area },
      point('Coast', 40.46, 19.481),
      point('Hill', 40.44, 19.50),
    ], land);

    expect(shapes.find(s => s.place.name === 'Mapped')).toMatchObject({ geometry: area, approximate: false });
    const coast = shapes.find(s => s.place.name === 'Coast')!;
    expect(areaContains(coast.geometry, { lat: 40.46, lng: 19.50 })).toBe(false);
  });

  it('caps a lone point to a few km when there is no land data', () => {
    const shapes = buildNeighbourhoodShapes([
      point('A', 40.46, 19.49), point('B', 40.46, 19.80), point('C', 40.80, 19.49),
    ], null);
    const a = shapes.find(s => s.place.name === 'A')!;

    expect(areaContains(a.geometry, { lat: 40.46, lng: 19.50 })).toBe(true);
    expect(areaContains(a.geometry, { lat: 40.46, lng: 19.60 })).toBe(false); // ~8 km away
  });
});

describe('neighbourhoodsFromFeatures', () => {
  it('lists every drawn neighbourhood from the centre outwards, with its source page', () => {
    const shapes = buildNeighbourhoodShapes([
      { ...point('Far', 40.50, 19.49), wikipedia: 'sq:Lagjja e Largët' },
      { ...point('Near', 40.461, 19.49), wikidata: 'Q42' },
      point('Mid', 40.48, 19.49),
    ], null);
    const listed = neighbourhoodsFromFeatures(shapesToFeatures(shapes), centre);

    expect(listed.map(n => n.name)).toEqual(['Near', 'Mid', 'Far']);
    expect(listed[0].sourceUrl).toBe('https://www.wikidata.org/wiki/Q42');
    expect(listed[1].sourceUrl).toMatch(/^https:\/\/www\.openstreetmap\.org\/node\/\d+$/);
    expect(listed[2].sourceUrl).toBe('https://sq.wikipedia.org/wiki/Lagjja_e_Larg%C3%ABt');
  });

  it('shows a Latin name for a Cyrillic neighbourhood and keeps the local one', () => {
    const shapes = buildNeighbourhoodShapes([
      { ...point('Врачар', 44.80, 20.48), nameEn: 'Vračar' },
      point('Dorćol', 44.82, 20.46),
      point('Zvezdara', 44.80, 20.50),
    ], null);
    const listed = neighbourhoodsFromFeatures(shapesToFeatures(shapes), { lat: 44.81, lng: 20.47 });
    const vracar = listed.find(n => n.nameLocal === 'Врачар');

    expect(vracar?.name).toBe('Vračar');
  });
});

describe('wikipediaUrl', () => {
  it('rejects a tag without a language', () => {
    expect(wikipediaUrl('Blloku')).toBeNull();
  });
});
