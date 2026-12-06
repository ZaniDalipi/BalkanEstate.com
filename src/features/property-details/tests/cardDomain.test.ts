import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import { cardFlags, priceTrend } from '../domain/cardFlags';
import { cardImageUrls, detailImageUrls, pricePerDay, pricePerSquareMetre } from '../domain/cardPrice';
import { cardAltText, cardTitle } from '../domain/cardText';
import { isRentalExpired } from '../domain/rentalStatus';

const DAY = 86_400_000;
const NOW = new Date(2026, 2, 22, 15).getTime();
const home = (extra: Partial<Property> = {}) => ({
  id: 'p', status: 'active', listingType: 'sale', price: 120_000, sqft: 60, propertyType: 'apartment',
  imageUrl: 'a', images: [], city: 'Durrës', country: 'Albania', ...extra,
}) as Property;

describe('rental status', () => {
  it('keeps a rental rented through its end date and frees it the day after', () => {
    expect(isRentalExpired(home({ status: 'rented', rentedUntil: new Date(2026, 2, 22, 9).getTime() }), NOW)).toBe(false);
    expect(isRentalExpired(home({ status: 'rented', rentedUntil: new Date(2026, 2, 21, 23).getTime() }), NOW)).toBe(true);
    expect(isRentalExpired(home({ status: 'rented' }), NOW)).toBe(false);
    expect(isRentalExpired(home({ status: 'active', rentedUntil: 0 }), NOW)).toBe(false);
  });
});

describe('card flags', () => {
  it('marks new listings for three days, and rentals', () => {
    expect(cardFlags(home({ createdAt: NOW - 2 * DAY }), NOW).isNew).toBe(true);
    expect(cardFlags(home({ createdAt: NOW - 4 * DAY }), NOW).isNew).toBe(false);
    expect(cardFlags(home({ listingType: undefined }), NOW).isRental).toBe(false);
    expect(cardFlags(home({ listingType: 'rent' }), NOW).isRental).toBe(true);
  });

  it('keeps the promotion tier only while the promotion runs', () => {
    expect(cardFlags(home({ isPromoted: true, promotionTier: 'featured', promotionEndDate: NOW + DAY }), NOW))
      .toMatchObject({ isActivelyPromoted: true, promotionTier: 'featured' });
    expect(cardFlags(home({ isPromoted: true, promotionTier: 'featured', promotionEndDate: NOW - DAY }), NOW))
      .toMatchObject({ isActivelyPromoted: false, promotionTier: null });
  });

  it('reads a price change against the first price', () => {
    expect(priceTrend({ price: 90, originalPrice: 100 })).toBe('down');
    expect(priceTrend({ price: 110, originalPrice: 100 })).toBe('up');
    expect(priceTrend({ price: 100, originalPrice: 100 })).toBeNull();
    expect(priceTrend({ price: 100 })).toBeNull();
  });
});

describe('card prices and photos', () => {
  it('works out per-day and per-m² prices', () => {
    expect(pricePerDay({ price: 600 })).toBe(20);
    expect(pricePerDay({ price: 70, rentPeriod: 'weekly' })).toBe(10);
    expect(pricePerDay({ price: 70, rentPeriod: 'daily' })).toBeNull();
    expect(pricePerSquareMetre(home())).toBe(2000);
    expect(pricePerSquareMetre(home({ propertyType: 'land' }))).toBeNull();
    expect(pricePerSquareMetre(home({ sqft: 0 }))).toBeNull();
  });

  it('pages through the main photo and up to nine others, once each', () => {
    const images = Array.from({ length: 12 }, (_, i) => ({ url: `i${i}` })) as Property['images'];
    expect(cardImageUrls({ imageUrl: 'i0', images })).toEqual(['i0', 'i1', 'i2', 'i3', 'i4', 'i5', 'i6', 'i7', 'i8', 'i9']);
    expect(detailImageUrls({ imageUrl: '', images: [{ url: 'x' }] as Property['images'] })).toEqual(['x']);
  });
});

describe('card text', () => {
  it('writes alt text from the facts the listing has', () => {
    expect(cardAltText(home({ title: 'Sea flat', beds: 2, baths: 1 }), 'Apartment', false))
      .toBe('Sea flat - 2 bed, 1 bath - Apartment for sale in Durrës, Albania');
    expect(cardAltText(home({ city: '', country: '' }), 'Apartment', true)).toBe('Apartment - Apartment for rent');
  });

  it('names an untitled listing by its rooms and type', () => {
    expect(cardTitle(home({ beds: 3 }), 'House', 'for Sale')).toBe('3-Bed House for Sale');
    expect(cardTitle(home(), 'Shop', 'for Rent')).toBe('Shop for Rent');
  });
});
