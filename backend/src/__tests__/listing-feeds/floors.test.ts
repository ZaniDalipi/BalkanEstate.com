import type { IListingSource } from '../../models/ListingSource';
import User from '../../models/User';
import { resolveFloors } from '../../services/listingAttributes/floors';
import { normalize } from '../../services/listingNormalizerService';

describe('resolveFloors', () => {
  it('uses the floor as the floor count when the feed has none', () => {
    expect(resolveFloors(5, null)).toEqual({ floorNumber: 5, totalFloors: 5 });
    expect(resolveFloors(5, undefined)).toEqual({ floorNumber: 5, totalFloors: 5 });
  });

  it('uses the floor when the feed floor count is unusable', () => {
    expect(resolveFloors(3, 0)).toEqual({ floorNumber: 3, totalFloors: 3 });
    expect(resolveFloors(3, 500)).toEqual({ floorNumber: 3, totalFloors: 3 });
  });

  it('keeps the feed floor count when it has one', () => {
    expect(resolveFloors(5, 8)).toEqual({ floorNumber: 5, totalFloors: 8 });
    expect(resolveFloors(null, 8)).toEqual({ totalFloors: 8 });
  });

  it('adds no floor count for a ground floor or no floor', () => {
    expect(resolveFloors(0, null)).toEqual({ floorNumber: 0 });
    expect(resolveFloors(null, null)).toEqual({});
    expect(resolveFloors(-1, null)).toEqual({});
  });
});

describe('normalize', () => {
  // Imported listings are filed under the system's external-seller account.
  beforeEach(async () => {
    await User.create({
      email: process.env.EXTERNAL_SELLER_EMAIL || 'external@balkanestateai.com',
      name: 'External listings',
      password: 'not-a-real-password-hash',
      role: 'private_seller',
      availableRoles: ['private_seller'],
      activeRole: 'private_seller',
      primaryRole: 'private_seller',
      isEmailVerified: true,
    });
  });

  const source = {
    slug: 'test-feed', baseUrl: 'https://example.ba', fieldMap: { title: 'title', description: 'description' },
  } as unknown as IListingSource;
  const record = (fields: Record<string, unknown>) => ({
    id: 'L-1',
    url: 'https://example.ba/oglas/1',
    raw: {
      title: 'Stan 70 m2', propertyType: 'apartment', price: '150000',
      city: 'Sarajevo', country: 'Bosnia and Herzegovina', lat: 43.85, lng: 18.41, ...fields,
    },
  });

  it('fills the floor count from the feed floor when the feed has no floor count', async () => {
    const property = await normalize(record({ floor: '5' }), source);
    expect(property).toMatchObject({ floorNumber: 5, totalFloors: 5 });
  });

  it('keeps the feed floor count when given', async () => {
    const property = await normalize(record({ floor: '5', totalFloors: '9' }), source);
    expect(property).toMatchObject({ floorNumber: 5, totalFloors: 9 });
  });
});
