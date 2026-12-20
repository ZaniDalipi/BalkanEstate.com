import { describe, expect, it } from 'vitest';
import { countryFromSearch, countryShareUrl, searchWithCountry } from '../../domain/explorerShareLink';

describe('explorerShareLink', () => {
  it('reads a covered country from the query', () => {
    expect(countryFromSearch('?country=albania')).toBe('albania');
    expect(countryFromSearch('?ref=x&country=north-macedonia')).toBe('north-macedonia');
  });

  it('ignores a missing or unknown country', () => {
    expect(countryFromSearch('')).toBeNull();
    expect(countryFromSearch('?country=atlantis')).toBeNull();
  });

  it('sets and removes the country, keeping the other parameters', () => {
    expect(searchWithCountry('?ref=x', 'serbia')).toBe('?ref=x&country=serbia');
    expect(searchWithCountry('?ref=x&country=serbia', 'albania')).toBe('?ref=x&country=albania');
    expect(searchWithCountry('?ref=x&country=serbia', null)).toBe('?ref=x');
    expect(searchWithCountry('?country=serbia', null)).toBe('');
  });

  it('builds the full link to share', () => {
    expect(countryShareUrl({ origin: 'https://example.com', pathname: '/en/', search: '' }, 'greece', 'explore'))
      .toBe('https://example.com/en/?country=greece#explore');
  });
});
