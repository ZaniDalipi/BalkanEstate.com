import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { listingName, searchItemList } from '../domain/searchJsonLd';

const home = (over: Partial<Property>): Property => ({
  id: 'p1', title: '', city: 'Tirana', country: 'Albania', propertyType: 'apartment', beds: 2, baths: 1, sqft: 80,
  price: 120000, imageUrl: 'https://img/1.jpg', ...over,
} as Property);

describe('searchJsonLd', () => {
  it('names an untitled listing from its rooms, type and place', () => {
    expect(listingName(home({}))).toBe('2-Bed apartment in Tirana, Albania');
    expect(listingName(home({ beds: 0, propertyType: undefined as unknown as Property['propertyType'] }))).toBe('Property in Tirana, Albania');
    expect(listingName(home({ title: 'Sea view flat' }))).toBe('Sea view flat');
  });

  it('lists at most 20 listings, numbered from 1, with offer, rooms, area and address', () => {
    const many = Array.from({ length: 25 }, (_, i) => home({ id: `p${i}` }));
    const list = searchItemList(many, { name: 'N', description: 'D', origin: 'https://x', search: '?city=Tirana' }, p => p.id);
    expect(list.url).toBe('https://x/search?city=Tirana');
    expect(list.numberOfItems).toBe(25);
    expect(list.itemListElement).toHaveLength(20);
    expect(list.itemListElement[0]).toEqual({
      '@type': 'ListItem',
      position: 1,
      url: 'https://x/property/p0',
      name: '2-Bed apartment in Tirana, Albania',
      image: 'https://img/1.jpg',
      item: {
        '@type': 'RealEstateListing',
        name: '2-Bed apartment in Tirana, Albania',
        url: 'https://x/property/p0',
        image: 'https://img/1.jpg',
        offers: { '@type': 'Offer', price: 120000, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
        numberOfBedrooms: 2,
        numberOfBathroomsTotal: 1,
        floorSize: { '@type': 'QuantitativeValue', value: 80, unitCode: 'MTK', unitText: 'm²' },
        address: { '@type': 'PostalAddress', addressLocality: 'Tirana', addressCountry: 'Albania' },
      },
    });
  });

  it('leaves out what a listing does not have', () => {
    const [entry] = searchItemList([home({ imageUrl: '', price: 0, beds: 0, baths: 0, sqft: 0 })], { name: '', description: '', origin: '', search: '' }, p => p.id).itemListElement;
    expect(entry).not.toHaveProperty('image');
    expect(Object.keys(entry.item)).toEqual(['@type', 'name', 'url', 'address']);
  });
});
