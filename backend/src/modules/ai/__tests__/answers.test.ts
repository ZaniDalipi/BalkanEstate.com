process.env.SKIP_TEST_DB = 'true';
import { readCityFigures } from '../domain/cityFigures';
import { accountDailyCalls, dailyCalls } from '../domain/dailyLimit';
import { readChatReply } from '../domain/searchChat';
import { readValuationOpinion } from '../domain/valuationInsight';
import { isPassingError } from '../infrastructure/geminiRetry';

const opinion = { estimatedValue: 100_000, valueLow: 90_000, valueHigh: 110_000, confidenceScore: 70, marketTrend: 'rising', aiInsights: 'Fine.' };

describe('what is believed of an answer', () => {
  it('a valuation stays near our own number', () => {
    expect(readValuationOpinion(opinion, 100_000)).toEqual(opinion);
    expect(readValuationOpinion({ ...opinion, estimatedValue: 9e9, valueLow: -5, valueHigh: 1, confidenceScore: 900, marketTrend: 'moon' }, 100_000))
      .toMatchObject({ estimatedValue: 115_000, valueLow: 80_500, valueHigh: 115_000, confidenceScore: 100, marketTrend: 'stable' });
    for (const bad of ['', null, [], { ...opinion, estimatedValue: 'a lot' }, { ...opinion, aiInsights: {} }]) {
      expect(readValuationOpinion(bad, 100_000)).toBeNull();
    }
  });

  it('a chat reply without the right shape asks to say it again', () => {
    for (const bad of ['', 'oops', '[]', '{"responseMessage":5}']) expect(readChatReply(bad)).toMatchObject({ searchQuery: null, isFinalQuery: false });
    expect(readChatReply('{"responseMessage":"ok","isFinalQuery":"true"}')).toEqual({ responseMessage: 'ok', searchQuery: null, isFinalQuery: false });
    expect(readChatReply(JSON.stringify({ responseMessage: 'x'.repeat(9_999), isFinalQuery: true })).responseMessage).toHaveLength(2_000);
  });

  it('a chat reply is found inside a code fence or behind a word too', () => {
    const reply = { responseMessage: 'Kuća u {Nišu}', searchQuery: { location: 'Nis' }, isFinalQuery: true };
    expect(readChatReply(`Here you go:\n\`\`\`json\n${JSON.stringify(reply)}\n\`\`\``)).toEqual(reply);
  });

  it('city figures are for the cities asked, with possible numbers', () => {
    const asked = [{ city: 'Tirana', country: 'Albania', countryCode: 'AL' }, { city: 'Nis', country: 'Serbia', countryCode: 'RS' }];
    const row = { avgPricePerSqm: 2400, medianPrice: 168000, priceGrowthYoY: 9, averageDaysOnMarket: 40, demandScore: 80, rentalYield: 5, investmentScore: 70, topNeighborhoods: ['Blloku', 5], marketTrend: 'rising', highlights: 'x' };
    const read = readCityFigures([
      { ...asked[0], ...row, countryCode: 'ZZ', featured: false }, { ...asked[1], ...row, avgPricePerSqm: 1e9 }, { city: 'Atlantis', country: 'Sea', ...row },
    ], asked);
    expect(read).toEqual([{ ...asked[0], ...row, topNeighborhoods: ['Blloku'], highlights: [] }]);
    expect(() => readCityFigures({}, asked)).toThrow();
  });
});

it('a wrong limit setting never means no limit', () => {
  for (const value of ['', '-1', 'Infinity', '1e9', undefined]) expect(dailyCalls('image', { GEMINI_DAILY_IMAGE_CALLS: value })).toBe(500);
  expect(dailyCalls('image', { GEMINI_DAILY_IMAGE_CALLS: '0' })).toBe(0);
  expect(accountDailyCalls(5)).toBe(1);
});

it('only trouble that passes is tried again', () => {
  expect(isPassingError({ status: 503 })).toBe(true);
  expect(isPassingError({ code: 'ECONNRESET' })).toBe(true);
  expect(isPassingError({ status: 403, message: '503' })).toBe(false);
  expect(isPassingError(new Error('API key not valid'))).toBe(false);
});
