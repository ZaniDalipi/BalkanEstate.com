// Property valuation and the city market refresh, through the real SDK to a local
// stand-in for the Claude API. The listing and market models are mocked; the Claude
// spend is kept in the in-memory test database.

const findOneAndUpdate = jest.fn();
const saved = jest.fn();

jest.mock('../../market/infrastructure/models/CityMarketData', () => ({
  __esModule: true,
  default: {
    exists: async () => ({ _id: 'x' }),
    findOne: () => ({ lean: async () => null }),
    findOneAndUpdate: (...args: unknown[]) => findOneAndUpdate(...args),
  },
}));
jest.mock('../../properties/infrastructure/models/Property', () => {
  const none = Object.assign(Promise.resolve([]), { sort: () => none, limit: () => none, lean: async () => [] });
  return { __esModule: true, default: { find: () => none } };
});
jest.mock('../../valuation/infrastructure/models/PropertyValuation', () => ({
  __esModule: true,
  default: class {
    constructor(fields: object) { Object.assign(this, fields); }
    save() { saved(); }
  },
}));
jest.mock('../../market/infrastructure/officialPriceDataService', () => ({
  fetchLiveCityPrice: async () => null,
  getOfficialSourceInfo: () => ({ name: 'Source', url: 'https://example.org' }),
}));
jest.mock('../../market/application/cityPriceQuarterService', () => ({ recordCityPriceSample: async () => undefined }));

import { createPropertyValuation } from '../../valuation/application/propertyValuationService';
import { updateAllCityMarketData } from '../../market/application/cityMarketRefresh';
import { say, sent, useFakeClaude } from './fakeClaude';

useFakeClaude();

describe('property valuation', () => {
  // No comparables and no city data: 100 m² at the regional €1,500 is €150,000.
  const value = () => createPropertyValuation({
    address: 'Rruga 1', city: 'Tirana', country: 'Albania', propertyType: 'apartment', sqft: 100, beds: 2, baths: 1,
  } as Parameters<typeof createPropertyValuation>[0]);
  const advice = {
    estimatedValue: 160000, valueLow: 150000, valueHigh: 170000, confidenceScore: 70, marketTrend: 'rising', aiInsights: 'Good.',
  };

  it('uses the advice of Claude', async () => {
    say(JSON.stringify(advice));
    expect(await value()).toMatchObject({ ...advice, pricePerSqm: 1600, breakdown: { baseValue: 150000 } });
    expect(sent[0].output_config.format!.schema.required).toHaveLength(6);
    expect(saved).toHaveBeenCalled();
  });

  it('holds the estimate within 15% of our own', async () => {
    say(JSON.stringify({ ...advice, estimatedValue: 900000 }));
    expect((await value()).estimatedValue).toBe(172500);
  });

  it('falls back to our own calculation when Claude gives nothing', async () => {
    say('', 'refusal');
    expect(await value()).toMatchObject({ estimatedValue: 150000, marketTrend: 'stable' });
  });
});

describe('city market refresh', () => {
  jest.setTimeout(60_000);
  // The refresh waits two seconds between batches; the tests need not.
  beforeEach(() => {
    const realSetTimeout = global.setTimeout;
    jest.spyOn(global, 'setTimeout').mockImplementation(((fn: () => void, ms?: number) =>
      realSetTimeout(fn, ms === 2000 ? 0 : ms)) as typeof setTimeout);
  });
  const tirana = () => findOneAndUpdate.mock.calls.find(([filter]) => filter.city === 'Tirana')![1];

  it('stores the figures of Claude, but never its price', async () => {
    // Every figure, each possible (the reader drops a row with a missing or impossible one); a low price that is not kept.
    say(JSON.stringify({ cities: [{
      city: 'Tirana', country: 'Albania', countryCode: 'AL', avgPricePerSqm: 150, medianPrice: 150000, priceGrowthYoY: 8,
      averageDaysOnMarket: 40, demandScore: 91, rentalYield: 5, investmentScore: 70, marketTrend: 'rising',
    }] }));
    await updateAllCityMarketData();

    expect(tirana()).toMatchObject({ demandScore: 91, dataSource: 'claude' });
    expect(tirana().avgPricePerSqm).toBeGreaterThan(1000);
    expect(sent[0].output_config.format!.type).toBe('json_schema');
  });

  it('keeps the stored figures when there is no key', async () => {
    delete process.env.ANTHROPIC_API_KEY;
    await updateAllCityMarketData();

    expect(sent).toHaveLength(0);
    expect(tirana()).not.toHaveProperty('demandScore');
    expect(tirana()).not.toHaveProperty('dataSource');
    expect(tirana().avgPricePerSqm).toBeGreaterThan(1000);
  });
});
