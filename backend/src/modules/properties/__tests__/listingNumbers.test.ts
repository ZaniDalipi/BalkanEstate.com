process.env.SKIP_TEST_DB = 'true';
import { listingNumberProblems } from '../domain/listingNumbers';

const fields = (input: Record<string, unknown>, stored = {}) => listingNumberProblems(input, stored).map(({ field }) => field);

describe('the numbers of a listing', () => {
  it('allows studios, basements, half bathrooms, free prices and empty fields', () => {
    expect(fields({ price: 0, isNegotiable: true, beds: 0, baths: 1.5, floorNumber: -2, totalFloors: 5, sqft: 28.75, yearBuilt: '', landArea: null, lat: 0, lng: 0 })).toEqual([]);
    expect(fields({ price: '85000', sqft: '64.5', beds: '2' })).toEqual([]);
    expect(fields({})).toEqual([]);
  });
  it.each([
    ['price', -1], ['price', Infinity], ['price', NaN], ['price', '1e9'], ['price', 1e12], ['price', { $gt: 0 }], ['price', [5]], ['sqft', -10], ['beds', -1], ['beds', 5_000],
    ['parking', 1.5], ['floorNumber', 9_999], ['floorNumber', -50], ['yearBuilt', 20_260], ['lat', 91], ['lng', -181], ['securityDeposit', -1], ['minimumLeaseDuration', 0],
  ])('refuses %s = %p', (field, value) => expect(fields({ [field]: value })).toEqual([field]));
  it('compares numbers that belong together, also with what is stored', () => {
    expect(fields({ floorNumber: 9, totalFloors: 5 })).toEqual(['floorNumber']);
    expect(fields({ floorNumber: 9 }, { totalFloors: 5 })).toEqual(['floorNumber']);
    expect(fields({ price: 5 }, { floorNumber: 9, totalFloors: 5 })).toEqual([]); // an old listing can still be edited
    expect(fields({ floorNumber: 9, totalFloors: 0 })).toEqual([]); // number of floors not known
    expect(fields({ netArea: 90, grossArea: 80 })).toEqual(['netArea']);
    expect(fields({ minimumLeaseDuration: 24, maximumLeaseDuration: 12 })).toEqual(['minimumLeaseDuration']);
  });
  it('checks the prices of single periods', () => {
    expect(fields({ priceIntervals: [{ price: 100 }, { price: -1 }] })).toEqual(['priceIntervals']);
    expect(fields({ priceIntervals: [null] })).toEqual(['priceIntervals']);
    expect(fields({ priceIntervals: [{ price: 100 }] })).toEqual([]);
  });
});
