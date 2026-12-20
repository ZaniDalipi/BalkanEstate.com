import { describe, expect, it } from 'vitest';
import { rentalFiltersFromUrl } from '../domain/rentalUrlFilters';

describe('rentalFiltersFromUrl', () => {
  it('reads place, country and type', () => {
    expect(rentalFiltersFromUrl('?country=albania&city=Tirana&propertyType=apartment'))
      .toEqual({ query: 'Tirana', country: 'albania', propertyType: 'apartment' });
  });

  it('still reads the older ?q=', () => {
    expect(rentalFiltersFromUrl('?q=%20Skopje ')).toEqual({ query: 'Skopje' });
  });

  it('accepts a country in any spelling the buy page accepts', () => {
    expect(rentalFiltersFromUrl('?country=North%20Macedonia').country).toBe('north-macedonia');
  });

  it('drops an unknown country or type instead of passing it on', () => {
    expect(rentalFiltersFromUrl('?country=narnia&propertyType=castle')).toEqual({});
  });

  it('leaves everything alone when there is no query string', () => {
    expect(rentalFiltersFromUrl('')).toEqual({});
  });
});
