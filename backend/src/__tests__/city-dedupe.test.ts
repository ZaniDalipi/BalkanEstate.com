/**
 * Cities listed once
 *
 * Duplicates came from two seeds racing (start-up ran the seed twice, and
 * every featured-cities page re-ran it), and from an admin adding "Vlorë"
 * next to the seeded "Vlore". These pin which record is kept.
 */

import { cityKey, dedupeCities, duplicateIdsToRemove, preferCityRecord } from '../modules/market/domain/cityDedupe';

describe('cityKey', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(cityKey('Vlorë', 'Albania')).toBe(cityKey('vlore', 'ALBANIA'));
    expect(cityKey('Novi  Sad', 'Serbia')).toBe(cityKey('Novi Sad', 'Serbia'));
  });

  it('keeps cities of the same name in different countries apart', () => {
    expect(cityKey('Mitrovica', 'Kosovo')).not.toBe(cityKey('Mitrovica', 'Serbia'));
  });
});

describe('preferCityRecord', () => {
  it('prefers featured, then real data over the fallback seed, then the newest', () => {
    const seed = { city: 'Vlore', country: 'Albania', featured: true, dataSource: 'manual', lastUpdated: new Date('2026-12-01') };
    const real = { ...seed, dataSource: 'gemini', lastUpdated: new Date('2026-01-01') };
    const hidden = { ...real, featured: false };
    const newerSeed = { ...seed, lastUpdated: new Date('2026-12-10') };

    expect(preferCityRecord(seed, real)).toBe(real);
    expect(preferCityRecord(hidden, seed)).toBe(seed);
    expect(preferCityRecord(seed, newerSeed)).toBe(newerSeed);
  });
});

describe('dedupeCities', () => {
  it('lists each city once, in the original order, using the better record', () => {
    const list = [
      { _id: 'a', city: 'Tirana', country: 'Albania', dataSource: 'manual' },
      { _id: 'b', city: 'Durres', country: 'Albania', dataSource: 'gemini' },
      { _id: 'c', city: 'Tirana', country: 'Albania', dataSource: 'gemini' },
    ];

    expect(dedupeCities(list).map(c => c._id)).toEqual(['c', 'b']);
    expect(duplicateIdsToRemove(list)).toEqual(['a']);
  });

  it('leaves a list without duplicates alone', () => {
    const list = [{ _id: 1, city: 'Split', country: 'Croatia' }, { _id: 2, city: 'Zadar', country: 'Croatia' }];

    expect(dedupeCities(list)).toEqual(list);
    expect(duplicateIdsToRemove(list)).toEqual([]);
  });
});
