process.env.SKIP_TEST_DB = 'true';
import { readCityFigures } from '../domain/cityFigures';
import { readChatReply } from '../domain/searchAssistant';
import { readValuationOpinion } from '../domain/valuationInsight';

const opinion = { estimatedValue: 100_000, valueLow: 90_000, valueHigh: 110_000, confidenceScore: 70, marketTrend: 'rising', aiInsights: 'Fine.' };

describe('what is believed of an answer', () => {
  it('a valuation stays near our own number', () => {
    expect(readValuationOpinion(JSON.stringify(opinion), 100_000)).toEqual(opinion);
    expect(readValuationOpinion(JSON.stringify({ ...opinion, estimatedValue: 9e9, valueLow: -5, valueHigh: 1, confidenceScore: 900, marketTrend: 'moon' }), 100_000))
      .toMatchObject({ estimatedValue: 115_000, valueLow: 80_500, valueHigh: 115_000, confidenceScore: 100, marketTrend: 'stable' });
    for (const bad of ['', 'null', '[]', JSON.stringify({ ...opinion, estimatedValue: 'a lot' }), JSON.stringify({ ...opinion, aiInsights: {} })]) {
      expect(readValuationOpinion(bad, 100_000)).toBeNull();
    }
  });

  it('a chat reply without the right shape asks to say it again', () => {
    for (const bad of ['', 'oops', '[]', '{"responseMessage":5}']) expect(readChatReply(bad)).toMatchObject({ searchQuery: null, isFinalQuery: false });
    expect(readChatReply('{"responseMessage":"ok","isFinalQuery":"true"}')).toEqual({ responseMessage: 'ok', searchQuery: null, isFinalQuery: false });
    expect(readChatReply(JSON.stringify({ responseMessage: 'x'.repeat(9_999), isFinalQuery: true })).responseMessage).toHaveLength(2_000);
  });

  it('city figures are for the cities asked, with possible numbers', () => {
    const asked = [{ city: 'Tirana', country: 'Albania', countryCode: 'AL' }, { city: 'Nis', country: 'Serbia', countryCode: 'RS' }];
    const row = { avgPricePerSqm: 2400, medianPrice: 168000, priceGrowthYoY: 9, averageDaysOnMarket: 40, demandScore: 80, rentalYield: 5, investmentScore: 70, topNeighborhoods: ['Blloku', 5], marketTrend: 'rising', highlights: 'x' };
    const read = readCityFigures(JSON.stringify([
      { ...asked[0], ...row, countryCode: 'ZZ', featured: false }, { ...asked[1], ...row, avgPricePerSqm: 1e9 }, { city: 'Atlantis', country: 'Sea', ...row },
    ]), asked);
    expect(read).toEqual([{ ...asked[0], ...row, topNeighborhoods: ['Blloku'], highlights: [] }]);
    expect(() => readCityFigures('{}', asked)).toThrow();
  });
});

