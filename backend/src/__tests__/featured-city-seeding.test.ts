/**
 * Featured-city seeding runs once at a time and never inserts a city twice.
 */

const exists = jest.fn();
const updateOne = jest.fn();

jest.mock('../modules/market/infrastructure/models/CityMarketData', () => ({
  __esModule: true,
  default: {
    exists: (...args: unknown[]) => exists(...args),
    updateOne: (...args: unknown[]) => updateOne(...args),
  },
}));
jest.mock('../modules/market/infrastructure/officialPriceDataService', () => ({
  fetchLiveCityPrice: jest.fn().mockResolvedValue(null),
  getOfficialSourceInfo: jest.fn().mockReturnValue({ name: 'Source', url: 'https://example.org' }),
}));

import { ensureAllFeaturedCitiesExist } from '../modules/market/application/cityMarketDataService';

describe('ensureAllFeaturedCitiesExist', () => {
  beforeEach(() => {
    exists.mockReset().mockResolvedValue(null);
    updateOne.mockReset().mockResolvedValue({ upsertedCount: 1 });
  });

  it('shares one run between overlapping callers', async () => {
    const first = ensureAllFeaturedCitiesExist();
    const second = ensureAllFeaturedCitiesExist();

    expect(second).toBe(first);
    await Promise.all([first, second]);
    const cities = updateOne.mock.calls.map(([filter]) => `${filter.city}|${filter.country}`);
    expect(new Set(cities).size).toBe(cities.length);
  });

  it('inserts atomically, leaving a city created meanwhile untouched', async () => {
    await ensureAllFeaturedCitiesExist();

    const [, update, options] = updateOne.mock.calls[0];
    expect(Object.keys(update)).toEqual(['$setOnInsert']);
    expect(options).toEqual({ upsert: true });
  });

  it('skips cities that already exist', async () => {
    exists.mockResolvedValue({ _id: 'x' });

    await ensureAllFeaturedCitiesExist();

    expect(updateOne).not.toHaveBeenCalled();
  });
});
