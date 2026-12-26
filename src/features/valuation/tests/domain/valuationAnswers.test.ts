import { describe, expect, it } from 'vitest';
import { answersOf, reportFileName, valuedPlace } from '../../domain/valuationAnswers';

const place = { countryCode: 'MK', cityName: 'Skopje', lat: 42, lng: 21.4, input: { location: { neighbourhood: ' Centar ' } } };

describe('what the owner told us', () => {
  it('lists answered questions in order, keeping "no" and leaving out "don\'t know"', () => {
    const answers = answersOf({ input: { details: { views: [], hasParking: false, hasElevator: null, floor: 0, areaSqm: 68, condition: 'good', bedrooms: null } } });
    expect(answers.map(({ field, value }) => [field, value])).toEqual([['areaSqm', 68], ['floor', 0], ['condition', 'good'], ['hasParking', false], ['views', []]]);
  });

  it('survives a valuation stored without details', () => {
    expect(answersOf({ input: {} })).toEqual([]);
    expect(answersOf({ input: { details: 'x' } })).toEqual([]);
    expect(valuedPlace({ ...place, cityName: undefined, input: {} })).toMatchObject({ city: undefined, area: undefined, country: 'MK' });
  });

  it('names the saved file after the place and day', () => {
    expect(reportFileName('Report: A/B', { ...place, calculatedAt: '2026-12-26T10:00:00Z' })).toBe('Report  A B Skopje Centar 2026-12-26');
  });
});
