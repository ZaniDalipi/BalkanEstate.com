import { describe, expect, it } from 'vitest';
import type { PublicUnit } from '../domain/types';
import { constructionStage, contactBarVisible, countUpValue, hasCoordinates, rangeOf, residenceChapters, residenceFigures, splitLead, unitMix } from '../domain/residenceStory';

const unit = (over: Partial<PublicUnit>): PublicUnit =>
  ({ id: Math.random().toString(36), unitType: 'apartment', availability: 'available', listingIds: [], ...over }) as PublicUnit;

describe('residenceFigures', () => {
  const units = [
    unit({ beds: 1, totalArea: 48, price: 90000, pricePerSqm: 1875 }),
    unit({ beds: 2, totalArea: 72, price: 140000, pricePerSqm: 1944, availability: 'sold' }),
    unit({ beds: 3, netArea: 110, priceOnRequest: true }),
    unit({ unitType: 'parking', price: 9000 }),
  ];

  it('counts homes only, and prices from what is still for sale', () => {
    const f = residenceFigures(units, [{ totalFloors: 6 }, { totalFloors: 9 }, {}]);
    expect(f).toEqual({
      buildings: 3,
      homes: 3,
      available: 2,
      maxFloors: 9,
      area: { min: 48, max: 110 },
      priceFrom: 90000,
      pricePerSqmFrom: 1875,
    });
  });

  it('falls back on the summary when the homes are not loaded yet', () => {
    const f = residenceFigures([], [], { total: 40, available: 12, priceMin: 65000, priceMax: 200000, currency: 'EUR' });
    expect(f).toMatchObject({ homes: 40, available: 12, priceFrom: 65000, area: null, maxFloors: null });
  });
});

describe('unitMix', () => {
  it('groups homes by bedrooms, counts studios as 0 and skips what is not a home', () => {
    const rows = unitMix([
      unit({ beds: 2, totalArea: 70, price: 150000 }),
      unit({ beds: 2, totalArea: 64, price: 130000, availability: 'reserved' }),
      unit({ unitType: 'studio', totalArea: 31, price: 60000 }),
      unit({ unitType: 'storage' }),
      unit({}),
    ]);
    expect(rows).toEqual([
      { beds: 0, total: 1, available: 1, area: { min: 31, max: 31 }, priceFrom: 60000, plan: null },
      { beds: 2, total: 2, available: 1, area: { min: 64, max: 70 }, priceFrom: 150000, plan: null },
    ]);
  });

  it('shows the plan of a home still for sale when it has one, else any plan of the type', () => {
    const plan = (url: string) => ({ url }) as PublicUnit['floorplan'];
    const rows = unitMix([
      unit({ beds: 1, availability: 'sold', floorplan: plan('sold.png') }),
      unit({ beds: 1, floorplan: plan('free.png') }),
      unit({ beds: 2, availability: 'sold', floorplan: plan('only.png') }),
      unit({ beds: 3 }),
    ]);
    expect(rows.map((r) => r.plan)).toEqual(['free.png', 'only.png', null]);
  });

  it('prices a sold-out type from all of its homes', () => {
    expect(unitMix([unit({ beds: 1, price: 80000, availability: 'sold' })])[0].priceFrom).toBe(80000);
  });
});

describe('splitLead', () => {
  it('takes the first paragraph as the lead', () => {
    expect(splitLead('First.\n\nSecond.\n  \nThird.')).toEqual({ lead: 'First.', rest: ['Second.', 'Third.'] });
    expect(splitLead(undefined)).toEqual({ lead: '', rest: [] });
  });
});

describe('small helpers', () => {
  it('rangeOf ignores empty and non-positive values', () => {
    expect(rangeOf([undefined, 0, 5, 3, null])).toEqual({ min: 3, max: 5 });
    expect(rangeOf([])).toBeNull();
  });

  it('constructionStage orders the statuses', () => {
    expect(constructionStage('planned')).toBe(0);
    expect(constructionStage('completed')).toBe(3);
  });

  it('countUpValue eases to the target and stops there', () => {
    expect(countUpValue(100, 0, 1000)).toBe(0);
    expect(countUpValue(100, 500, 1000)).toBe(88);
    expect(countUpValue(100, 2000, 1000)).toBe(100);
    expect(countUpValue(100, 10, 0)).toBe(100);
  });
});

describe('residenceChapters', () => {
  it('numbers the chapters a residence has, consecutively', () => {
    const all = residenceChapters({ types: true, amenities: true, buildings: true, location: true });
    expect([...all.entries()]).toEqual([
      ['overview', '01'], ['types', '02'], ['details', '03'], ['amenities', '04'], ['buildings', '05'], ['units', '06'], ['location', '07'],
    ]);
    expect([...residenceChapters({ gallery: true, types: false, amenities: false, buildings: false, location: false }).keys()]).toEqual(['overview', 'gallery', 'details', 'units']);
    const profile = residenceChapters({ types: false, specs: true, timeline: true, payment: true, amenities: false, buildings: false, location: false });
    expect([...profile.keys()]).toEqual(['overview', 'details', 'specs', 'timeline', 'payment', 'units']);
    const bare = residenceChapters({ types: false, amenities: false, buildings: false, location: false });
    expect([...bare.entries()]).toEqual([['overview', '01'], ['details', '02'], ['units', '03']]);
  });

  it('hasCoordinates needs both numbers', () => {
    expect(hasCoordinates({ lat: 41.3, lng: 19.8 })).toBe(true);
    expect(hasCoordinates({ lat: 41.3 })).toBe(false);
    expect(hasCoordinates({ lat: Number.NaN, lng: 1 })).toBe(false);
  });
});

describe('contactBarVisible', () => {
  it('shows from the start, and hides while the contact section is on screen', () => {
    expect(contactBarVisible(5000, 800)).toBe(true);
    expect(contactBarVisible(300, 800)).toBe(false);
    expect(contactBarVisible(-200, 800)).toBe(false);
    expect(contactBarVisible(null, 800)).toBe(true);
  });

  it('stays off the full-screen hero (tablets) until it has mostly scrolled away', () => {
    expect(contactBarVisible(5000, 800, 800)).toBe(false);
    expect(contactBarVisible(5000, 800, 600)).toBe(false);
    expect(contactBarVisible(5000, 800, 400)).toBe(true);
    expect(contactBarVisible(5000, 800, -100)).toBe(true);
    expect(contactBarVisible(300, 800, -100)).toBe(false);
  });
});
