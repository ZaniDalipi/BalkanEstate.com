/**
 * The listing as the API contract describes it (`backend/src/contracts/property.ts`)
 * goes through the web app's mapper. The assignment to `PropertyRecord` fails the
 * type-check if the contract and the record drift apart.
 */
import { describe, expect, it } from 'vitest';
import type { PropertyCoreDTO } from '@/backend/src/contracts/property';
import type { PropertyRecord } from '../domain/propertyRecord';
import { transformBackendProperty } from '../domain/propertyFromRecord';

const fromApi: PropertyCoreDTO = {
  _id: '64b7f0c2a1b2c3d4e5f60718',
  id: 'AbCdEfGh12345678',
  title: 'Sea-view apartment',
  description: 'Bright two-bedroom flat.',
  address: 'Mediteranska 1',
  city: 'Budva',
  country: 'Montenegro',
  lat: 42.28,
  lng: 18.84,
  price: 185000,
  isNegotiable: false,
  listingType: 'rent',
  rentPeriod: 'weekly',
  status: 'active',
  propertyType: 'apartment',
  beds: 2,
  baths: 1,
  sqft: 64,
  imageUrl: 'https://media.example.test/p/1/w960.webp',
  images: [{ url: 'https://media.example.test/p/1/w960.webp', tag: 'living_room' }],
  amenities: ['wifi'],
  specialFeatures: ['sea view'],
  createdAt: '2026-01-02T10:00:00.000Z',
  sellerId: { _id: 'u1', name: 'Ana', phone: '+382 1', agencyName: 'Adriatic Homes', gender: 'female' },
};

describe('the listing contract and the web app mapper', () => {
  it('maps a listing shaped by the contract', () => {
    const record: PropertyRecord = fromApi;
    const property = transformBackendProperty(record);

    expect(property).toMatchObject({
      id: 'AbCdEfGh12345678',
      title: 'Sea-view apartment',
      listingType: 'rent',
      rentPeriod: 'weekly',
      status: 'active',
      propertyType: 'apartment',
      price: 185000,
      images: [{ url: 'https://media.example.test/p/1/w960.webp', tag: 'living_room' }],
      amenities: ['wifi'],
    });
    expect(property.seller).toMatchObject({ name: 'Ana', agencyName: 'Adriatic Homes', gender: 'female' });
  });
});
