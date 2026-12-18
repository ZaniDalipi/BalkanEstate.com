/**
 * Balconies, terraces, basements and parking are stored with the listing, and
 * saved-search alerts find them. Listings written before these fields existed
 * have none of them stored: they read as "not stated", never as an error, and
 * an alert saved before the terrace/basement filters existed still matches.
 */

import mongoose from 'mongoose';
import Property, { IProperty } from '../models/Property';
import { IFilters } from '../models/SavedSearch';
import { propertyMatchesFilters } from '../jobs/propertyAlertsJob';

const base = (over: Record<string, unknown> = {}) => ({
  sellerId: new mongoose.Types.ObjectId(),
  createdByName: 'Spaces Test',
  createdByEmail: 'spaces@test.local',
  createdAsRole: 'private_seller',
  listingType: 'sale',
  title: 'Flat with spaces',
  status: 'active',
  price: 150000,
  address: '1 Test St',
  city: 'Pristina',
  country: 'Kosovo',
  beds: 3, baths: 1, livingRooms: 1, sqft: 80, yearBuilt: 2020,
  description: 'Test listing',
  imageUrl: 'https://placeholder.test/a.jpg',
  images: [], specialFeatures: [], materials: [],
  lat: 42.66, lng: 21.16,
  propertyType: 'apartment',
  ...over,
});

describe('a listing saves its spaces to the database', () => {
  it('stores balconies, terraces, basement rooms, parking and their areas', async () => {
    const created = await Property.create(base({
      balconies: 2, balconyArea: 12, terraces: 1, terraceArea: 20.5,
      basementRooms: 2, basementArea: 15, parking: 2, parkingArea: 25, hallways: 1,
    }));
    const stored = await Property.findById(created._id).lean();
    expect(stored).toMatchObject({
      balconies: 2, balconyArea: 12, terraces: 1, terraceArea: 20.5,
      basementRooms: 2, basementArea: 15, parking: 2, parkingArea: 25, hallways: 1,
      hasBalcony: true,
    });
  });

  it('does not give a listing without them invented values', async () => {
    const created = await Property.create(base());
    const stored = await Property.findById(created._id).lean();
    for (const field of ['balconies', 'terraces', 'basementRooms', 'balconyArea', 'terraceArea', 'basementArea', 'parkingArea']) {
      expect(stored).not.toHaveProperty(field);
    }
  });

  it('reads an old listing written before the fields existed, and lets it be edited', async () => {
    const { insertedId } = await Property.collection.insertOne(base({ parking: 1 }));
    const old = await Property.findById(insertedId);
    expect(old?.terraces).toBeUndefined();
    old!.terraces = 1;
    await old!.save();
    const stored = await Property.findById(insertedId).lean();
    expect(stored?.terraces).toBe(1);
    expect(stored?.parking).toBe(1);
  });
});

describe('saved-search alerts find the spaces', () => {
  const listing = (over: Partial<IProperty> = {}) => base(over) as unknown as IProperty;
  const filters = (over: Partial<IFilters>) => ({ ...over }) as IFilters;

  it('takes a counted balcony for a balcony even when the box was not ticked', () => {
    expect(propertyMatchesFilters(listing({ balconies: 1 }), filters({ hasBalcony: true }))).toBe(true);
    expect(propertyMatchesFilters(listing({ hasBalcony: true }), filters({ hasBalcony: true }))).toBe(true);
    expect(propertyMatchesFilters(listing(), filters({ hasBalcony: true }))).toBe(false);
  });

  it('matches a terrace or a basement only where one is counted', () => {
    expect(propertyMatchesFilters(listing({ terraces: 1 }), filters({ hasTerrace: true }))).toBe(true);
    expect(propertyMatchesFilters(listing({ terraces: 0 }), filters({ hasTerrace: true }))).toBe(false);
    expect(propertyMatchesFilters(listing({ basementRooms: 2 }), filters({ hasBasement: true }))).toBe(true);
    expect(propertyMatchesFilters(listing(), filters({ hasBasement: true }))).toBe(false);
  });

  it('still matches with a search saved before the filters existed', () => {
    expect(propertyMatchesFilters(listing(), filters({ hasBalcony: null }))).toBe(true);
  });

  it('finds garages by type and by the spaces they have', () => {
    const garage = listing({ propertyType: 'parking', parking: 2, beds: 0, baths: 0 });
    expect(propertyMatchesFilters(garage, filters({ propertyType: 'parking', minParking: 2 }))).toBe(true);
    expect(propertyMatchesFilters(garage, filters({ propertyType: 'commercial' }))).toBe(false);
  });
});
