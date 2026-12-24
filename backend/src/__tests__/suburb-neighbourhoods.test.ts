/**
 * The neighbourhood list comes from OpenStreetMap
 *
 * Before, every city's list was a short hand-typed set (Vlorë had four, one
 * placed 8 km off). Now the list is every neighbourhood drawn on the map,
 * and the hand list is only a fallback when OSM has nothing.
 */

jest.mock('../modules/geo/application/geoDataService', () => ({ getCityGeoData: jest.fn() }));
jest.mock('../modules/market/infrastructure/officialPriceDataService', () => ({
  fetchLiveCityPrice: jest.fn().mockResolvedValue(null),
  getOfficialSourceInfo: jest.fn().mockReturnValue({ name: 'INSTAT', url: 'https://www.instat.gov.al' }),
}));
jest.mock('../modules/market/infrastructure/models/SuburbData', () => ({
  __esModule: true,
  default: {
    findOne: jest.fn().mockResolvedValue(null),
    findOneAndUpdate: jest.fn().mockResolvedValue(null),
  },
}));

import { getCityGeoData } from '../modules/geo/application/geoDataService';
import { getSuburbData } from '../modules/market/application/suburbDataService';

const mockedGeo = getCityGeoData as jest.MockedFunction<typeof getCityGeoData>;

const feature = (name: string, lat: number, lng: number, extra: Record<string, unknown> = {}) => ({
  type: 'Feature' as const,
  id: name,
  properties: { osm_id: 1, osm_type: 'node', name, name_en: null, place: 'neighbourhood', approximate: true, center: [lng, lat], ...extra },
  geometry: {
    type: 'Polygon' as const,
    coordinates: [[[lng - 0.005, lat - 0.005], [lng + 0.005, lat - 0.005], [lng + 0.005, lat + 0.005], [lng - 0.005, lat - 0.005]] as Array<[number, number]>],
  },
});

describe('getSuburbData', () => {
  beforeEach(() => mockedGeo.mockReset());

  it('lists every OSM neighbourhood, priced from the centre outwards', async () => {
    mockedGeo.mockResolvedValue({
      source: 'place',
      center: { lat: 40.466, lng: 19.489 },
      fetchedAt: new Date(),
      boundaries: {
        type: 'FeatureCollection',
        features: [
          feature('Skelë', 40.44, 19.48),
          feature('Lagjja Pavarësia', 40.467, 19.489, { wikipedia: 'sq:Pavarësia' }),
          feature('Uji i Ftohtë', 40.42, 19.48),
          feature('Lungomare', 40.455, 19.483),
          feature('Kryegjyshata', 40.470, 19.495),
        ],
      },
    });

    const data = await getSuburbData('Vlore', 'Albania');

    expect(data.neighbourhoodSource).toBe('osm');
    expect(data.suburbs).toHaveLength(5);
    const byName = Object.fromEntries(data.suburbs.map(s => [s.name, s]));
    expect(byName['Lagjja Pavarësia'].stats.avgPricePerSqm)
      .toBeGreaterThan(byName['Uji i Ftohtë'].stats.avgPricePerSqm);
    expect(byName['Lagjja Pavarësia'].sourceUrl).toMatch(/^https:\/\/sq\.wikipedia\.org\/wiki\//);
    expect(byName['Skelë'].approximate).toBe(true);
    expect(data.suburbs.map(s => s.rank).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });

  it('falls back to the curated list when OSM has nothing', async () => {
    mockedGeo.mockResolvedValue(null);

    const data = await getSuburbData('Vlore', 'Albania');

    expect(data.neighbourhoodSource).toBe('curated');
    expect(data.suburbs.length).toBeGreaterThan(0);
  });
});
