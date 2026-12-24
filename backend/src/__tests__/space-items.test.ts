/**
 * Named balconies, terraces, basement rooms and parking spots: what the API
 * accepts, the counts and areas derived from them, and that a listing keeps
 * only the kinds its type has.
 */

import mongoose from 'mongoose';
import Property from '../modules/properties/infrastructure/models/Property';
import {
  MAX_SPACE_NAME_LENGTH,
  parseSpaceItems,
  spaceItemTotals,
  spaceItemsForType,
} from '../shared/listing/spaceItems';

describe('parseSpaceItems', () => {
  it('leaves the stored list alone when nothing is sent, and clears it on null', () => {
    expect(parseSpaceItems(undefined)).toEqual({ ok: true, value: undefined });
    expect(parseSpaceItems(null)).toEqual({ ok: true, value: [] });
  });

  it('trims names, drops blank names and zero areas, rounds areas', () => {
    const result = parseSpaceItems([
      { kind: 'terrace', name: '  Rooftop ', area: 30.456 },
      { kind: 'terrace', name: '   ', area: 0 },
      { kind: 'parking' },
    ]);
    expect(result).toEqual({
      ok: true,
      value: [{ kind: 'terrace', name: 'Rooftop', area: 30.46 }, { kind: 'terrace' }, { kind: 'parking' }],
    });
  });

  it.each([
    ['not a list', { kind: 'terrace' }],
    ['an unknown kind', [{ kind: 'pool' }]],
    ['a name that is not text', [{ kind: 'balcony', name: 5 }]],
    ['a name that is too long', [{ kind: 'balcony', name: 'x'.repeat(MAX_SPACE_NAME_LENGTH + 1) }]],
    ['markup in a name', [{ kind: 'balcony', name: '<b>Big</b>' }]],
    ['a negative area', [{ kind: 'basement', area: -1 }]],
    ['an area that is not a number', [{ kind: 'basement', area: '20' }]],
    ['too many of one kind', Array.from({ length: 11 }, () => ({ kind: 'terrace' }))],
  ])('rejects %s', (_label, input) => {
    expect(parseSpaceItems(input).ok).toBe(false);
  });
});

describe('spaceItemTotals', () => {
  it('counts each kind listed and sums the areas given', () => {
    expect(spaceItemTotals([
      { kind: 'terrace', area: 12.5 }, { kind: 'terrace', area: 7.5 }, { kind: 'parking' },
    ])).toEqual({ terraces: 2, terraceArea: 20, parking: 1 });
  });

  it('says nothing about kinds that are not listed', () => {
    expect(spaceItemTotals([])).toEqual({});
  });
});

describe('spaceItemsForType', () => {
  it('drops kinds the type does not carry, and parking spots on a parking listing', () => {
    const items = [{ kind: 'balcony' as const }, { kind: 'parking' as const }];
    expect(spaceItemsForType(items, 'commercial', new Set(['parking']))).toEqual([{ kind: 'parking' }]);
    expect(spaceItemsForType(items, 'parking', new Set(['parking', 'balconies']))).toEqual([{ kind: 'balcony' }]);
  });
});

const base = (over: Record<string, unknown> = {}) => ({
  sellerId: new mongoose.Types.ObjectId(),
  createdByName: 'Spaces Test',
  createdByEmail: 'spaces@test.local',
  createdAsRole: 'private_seller',
  listingType: 'sale',
  title: 'Flat with named spaces',
  status: 'active',
  price: 150000,
  address: '1 Test St',
  city: 'Pristina',
  country: 'Kosovo',
  beds: 2, baths: 1, livingRooms: 1, sqft: 70, yearBuilt: 2020,
  description: 'Test listing',
  imageUrl: 'https://placeholder.test/a.jpg',
  images: [], specialFeatures: [], materials: [],
  lat: 42.66, lng: 21.16,
  propertyType: 'apartment',
  ...over,
});

describe('a listing stores its named spaces', () => {
  it('saves and reads them back in order', async () => {
    const created = await Property.create(base({
      terraces: 2, terraceArea: 42,
      spaceItems: [{ kind: 'terrace', name: 'Rooftop', area: 30 }, { kind: 'terrace', area: 12 }],
    }));
    const stored = await Property.findById(created._id).lean();
    expect(stored?.spaceItems).toEqual([{ kind: 'terrace', name: 'Rooftop', area: 30 }, { kind: 'terrace', area: 12 }]);
  });

  it('drops the named balconies when the listing becomes premises, which have none', async () => {
    const created = await Property.create(base({
      balconies: 1, parking: 1,
      spaceItems: [{ kind: 'balcony', name: 'Street side' }, { kind: 'parking', name: 'Garage' }],
    }));
    created.propertyType = 'commercial';
    await created.save();
    const stored = await Property.findById(created._id).lean();
    expect(stored?.spaceItems).toEqual([{ kind: 'parking', name: 'Garage' }]);
  });

  it('leaves listings without named spaces without the field', async () => {
    const created = await Property.create(base());
    const stored = await Property.findById(created._id).lean();
    expect(stored).not.toHaveProperty('spaceItems');
  });
});
