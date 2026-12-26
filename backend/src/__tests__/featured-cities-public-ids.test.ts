process.env.SKIP_TEST_DB = 'true';

/** The featured cities are sent with public ids, never database ids. */
import type { Request, Response } from 'express';
import { encodeId } from '../shared/utils/idObfuscation';

const RAW = '6b2ff5285dce95025b467378';

jest.mock('../modules/market/application/cityMarketDataService', () => ({
  ...jest.requireActual('../modules/market/application/cityMarketDataService'),
  getFeaturedCities: jest.fn(async () => [
    { _id: RAW, city: 'Tirana', country: 'Albania' },
    { city: 'Durrës', country: 'Albania' },
  ]),
}));

import { getFeaturedCitiesController } from '../modules/market/presentation/cityMarketDataController';

it('encodes each city id and leaves a city without one as it is', async () => {
  const json = jest.fn();
  const res = { json, status: jest.fn().mockReturnThis() } as unknown as Response;
  await getFeaturedCitiesController({ query: {} } as unknown as Request, res);
  const body = json.mock.calls[0][0];
  expect(body.cities).toEqual([
    { _id: encodeId(RAW), city: 'Tirana', country: 'Albania' },
    { city: 'Durrës', country: 'Albania' },
  ]);
  expect(body.count).toBe(2);
});
