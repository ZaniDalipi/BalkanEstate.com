import { describe, expect, it } from 'vitest';
import { EXPLORER_PROPERTY_TYPES, isExplorerPropertyType } from '../domain/explorerSearch';
import { explorerSearchPath } from '../presentation/explorerSearchPath';
import type { ExplorerFilters } from '../domain/explorerTypes';
import { isPropertyTypeFilter } from '@/src/shared/types/property.types';

const base: ExplorerFilters = { deal: 'sale', countryKey: null, city: '', propertyType: 'any' };

describe('explorerSearchPath', () => {
  it('is the plain search page when nothing is chosen', () => {
    expect(explorerSearchPath(base)).toBe('/search');
  });

  it('carries country, city and type in the URL the search page reads', () => {
    expect(explorerSearchPath({ ...base, countryKey: 'north-macedonia', city: 'Skopje', propertyType: 'apartment' }))
      .toBe('/search?country=north-macedonia&city=Skopje&propertyType=apartment');
  });

  it('sends rent searches to the rentals page with the same parameters', () => {
    expect(explorerSearchPath({ ...base, deal: 'rent', countryKey: 'albania', city: 'Tirana' })).toBe('/rentals?country=albania&city=Tirana');
  });

  it('encodes awkward city names', () => {
    expect(explorerSearchPath({ ...base, countryKey: 'serbia', city: 'Novi Sad & Co' })).toBe('/search?country=serbia&city=Novi+Sad+%26+Co');
  });

  it('never sends a city without its country', () => {
    expect(explorerSearchPath({ ...base, city: 'Skopje' })).toBe('/search');
  });

  it('only offers property types the search pages accept', () => {
    for (const type of EXPLORER_PROPERTY_TYPES) expect(isPropertyTypeFilter(type), type).toBe(true);
    expect(isExplorerPropertyType('castle')).toBe(false);
  });
});
