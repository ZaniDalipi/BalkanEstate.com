/**
 * Neighbourhood facts
 *
 * Every fact has a source a reader can open: counts and area from
 * OpenStreetMap, population from OSM or Wikidata, description and photo from
 * the Wikipedia/Wikidata pages the neighbourhood's own OSM tags point to.
 */

jest.mock('../modules/geo/application/geoDataService', () => ({ getCityGeoData: jest.fn() }));
jest.mock('../modules/geo/domain/neighbourhoods/fetchCityOsm', () => ({ runOverpass: jest.fn() }));
jest.mock('../modules/geo/domain/neighbourhoods/facts/wikiClient', () => ({
  fetchWikidata: jest.fn(),
  fetchSummary: jest.fn(),
}));
jest.mock('../modules/geo/infrastructure/models/NeighbourhoodFacts', () => ({
  __esModule: true,
  default: {
    findOne: jest.fn(() => ({ lean: () => Promise.resolve(null) })),
    findOneAndUpdate: jest.fn(() => Promise.resolve(null)),
  },
}));

import { getCityGeoData } from '../modules/geo/application/geoDataService';
import { runOverpass } from '../modules/geo/domain/neighbourhoods/fetchCityOsm';
import { fetchSummary, fetchWikidata } from '../modules/geo/domain/neighbourhoods/facts/wikiClient';
import { getNeighbourhoodFacts } from '../modules/geo/application/neighbourhoodFactsService';
import { parsePopulation } from '../modules/geo/domain/neighbourhoods/overpassToPlaces';
import { buildAmenityQuery, parseAmenityResponse } from '../modules/geo/domain/neighbourhoods/facts/amenityQuery';
import { countAmenities } from '../modules/geo/domain/neighbourhoods/facts/countAmenities';
import {
  commonsThumbUrl, parseSummary, parseWikidataEntity, parseWikipediaTag,
} from '../modules/geo/domain/neighbourhoods/facts/wikiParsing';
import { areaKm2 } from '../modules/geo/domain/neighbourhoods/planarGeometry';
import type { AreaGeometry } from '../modules/geo/domain/neighbourhoods/types';

const square = (lng: number, lat: number, size: number): AreaGeometry => ({
  type: 'Polygon',
  coordinates: [[[lng, lat], [lng + size, lat], [lng + size, lat + size], [lng, lat + size], [lng, lat]]],
});

describe('parsePopulation', () => {
  it.each([
    ['12500', 12500], ['12 500', 12500], ['12,500', 12500], ['about 5000', null], ['0', null], [undefined, null],
  ])('%s → %s', (tag, expected) => {
    expect(parsePopulation(tag as string | undefined)).toBe(expected);
  });
});

describe('amenity lookup', () => {
  it('asks for every category inside the city box, ids and centres only', () => {
    const q = buildAmenityQuery({ south: 40.4, west: 19.4, north: 40.5, east: 19.5 });

    expect(q).toContain('make cat name="education"');
    expect(q).toContain('nwr["natural"="beach"](40.4,19.4,40.5,19.5);');
    expect(q).toContain('out ids center qt;');
  });

  it('splits the response at the category markers', () => {
    const points = parseAmenityResponse([
      { type: 'cat', tags: { name: 'education' } },
      { type: 'node', id: 1, lat: 40.45, lon: 19.45 },
      { type: 'way', id: 2, center: { lat: 40.46, lon: 19.46 } },
      { type: 'cat', tags: { name: 'parks' } },
      { type: 'node', id: 3, lat: 40.47, lon: 19.47 },
      { type: 'cat', tags: { name: 'unknown' } },
      { type: 'node', id: 4, lat: 40.47, lon: 19.47 },
    ]);

    expect(points.map(p => p.category)).toEqual(['education', 'education', 'parks']);
  });

  it('counts each point in the neighbourhood that holds it', () => {
    const counts = countAmenities(
      [square(19.40, 40.40, 0.05), square(19.45, 40.40, 0.05)],
      [
        { category: 'education', lat: 40.42, lng: 19.42 },
        { category: 'education', lat: 40.42, lng: 19.47 },
        { category: 'transit', lat: 40.42, lng: 19.47 },
        { category: 'transit', lat: 41.00, lng: 19.47 }, // outside every neighbourhood
      ],
    );

    expect(counts[0].education).toBe(1);
    expect(counts[1]).toMatchObject({ education: 1, transit: 1 });
  });
});

describe('areaKm2', () => {
  it('measures a 1 km square as ~1 km²', () => {
    const lat = 40.46;
    const dLat = 1 / 111.32;
    const dLng = 1 / (111.32 * Math.cos((lat * Math.PI) / 180));
    const area: AreaGeometry = {
      type: 'Polygon',
      coordinates: [[[19.48, lat], [19.48 + dLng, lat], [19.48 + dLng, lat + dLat], [19.48, lat + dLat], [19.48, lat]]],
    };

    expect(areaKm2(area)).toBeCloseTo(1, 1);
  });
});

describe('wiki parsing', () => {
  it('reads a wikipedia tag', () => {
    expect(parseWikipediaTag('sq:Blloku')).toEqual({ lang: 'sq', title: 'Blloku' });
    expect(parseWikipediaTag('Blloku')).toBeNull();
  });

  it('takes the latest population and the image from Wikidata', () => {
    const facts = parseWikidataEntity({
      entities: {
        Q1: {
          sitelinks: { enwiki: { site: 'enwiki', title: 'Blloku' }, sqwiki: { site: 'sqwiki', title: 'Blloku' }, commonswiki: { site: 'commonswiki', title: 'Category:Blloku' } },
          claims: {
            P1082: [
              { rank: 'normal', mainsnak: { datavalue: { value: { amount: '+9000' } } }, qualifiers: { P585: [{ datavalue: { value: { time: '+2001-01-01T00:00:00Z' } } }] } },
              { rank: 'normal', mainsnak: { datavalue: { value: { amount: '+12000' } } }, qualifiers: { P585: [{ datavalue: { value: { time: '+2023-01-01T00:00:00Z' } } }] } },
            ],
            P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'Blloku Tirana.jpg' } } }],
          },
        },
      },
    }, 'Q1');

    expect(facts).toEqual({ sitelinks: { en: 'Blloku', sq: 'Blloku' }, population: 12000, imageFile: 'Blloku Tirana.jpg' });
  });

  it('skips disambiguation pages and keeps only Wikimedia thumbnails', () => {
    expect(parseSummary({ type: 'disambiguation', extract: 'x', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/X' } } }, 'en')).toBeNull();
    expect(parseSummary({
      type: 'standard',
      extract: 'Skelë is a neighbourhood of Vlorë.',
      thumbnail: { source: 'https://evil.example/x.jpg' },
      content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Skel%C3%AB' } },
    }, 'en')).toEqual({
      lang: 'en', text: 'Skelë is a neighbourhood of Vlorë.', url: 'https://en.wikipedia.org/wiki/Skel%C3%AB', thumbnail: null,
    });
  });

  it('builds the Commons thumbnail path from the file name hash', () => {
    expect(commonsThumbUrl('Example.jpg', 320))
      .toBe('https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Example.jpg/320px-Example.jpg');
  });
});

describe('getNeighbourhoodFacts', () => {
  const feature = (name: string, geometry: AreaGeometry, extra: Record<string, unknown> = {}) => ({
    type: 'Feature' as const,
    id: name,
    properties: { osm_id: 7, osm_type: 'node', name, name_en: null, approximate: true, ...extra },
    geometry: geometry as never,
  });

  beforeEach(() => {
    jest.mocked(getCityGeoData).mockResolvedValue({
      source: 'place',
      center: null,
      fetchedAt: new Date(),
      boundaries: {
        type: 'FeatureCollection',
        features: [
          feature('Skelë', square(19.40, 40.40, 0.05), { wikidata: 'Q5', population: 8000 }),
          feature('Lungomare', square(19.45, 40.40, 0.05)),
        ],
      },
    });
    jest.mocked(fetchWikidata).mockResolvedValue({ sitelinks: { en: 'Skelë', sq: 'Skela' }, population: 9999, imageFile: 'Skele.jpg' });
    jest.mocked(fetchSummary).mockImplementation(async (lang: string) => ({
      lang, text: `About Skelë (${lang})`, url: `https://${lang}.wikipedia.org/wiki/Skel`, thumbnail: null,
    }));
  });

  it('combines OSM counts, OSM population and the linked Wikipedia pages', async () => {
    jest.mocked(runOverpass).mockResolvedValue([
      { type: 'cat', tags: { name: 'education' } },
      { type: 'node', id: 1, lat: 40.42, lon: 19.42 },
    ] as never);

    const [skele, lungomare] = await getNeighbourhoodFacts('Vlore', 'Albania');

    expect(skele.amenities?.education).toBe(1);
    expect(skele).toMatchObject({ population: 8000, populationSource: 'osm', areaIsEstimated: true });
    expect(skele.summaries.map(s => s.lang)).toEqual(['en', 'sq']);
    expect(skele.image?.url).toMatch(/^https:\/\/upload\.wikimedia\.org\/.*Skele\.jpg$/);
    expect(lungomare).toMatchObject({ population: null, summaries: [], image: null });
    expect(lungomare.osmUrl).toBe('https://www.openstreetmap.org/node/7');
  });

  it('still answers when the amenity lookup fails', async () => {
    jest.mocked(runOverpass).mockRejectedValue(new Error('Overpass down'));

    const facts = await getNeighbourhoodFacts('Durres', 'Albania');

    expect(facts).toHaveLength(2);
    expect(facts[0].amenities).toBeNull();
  });
});
