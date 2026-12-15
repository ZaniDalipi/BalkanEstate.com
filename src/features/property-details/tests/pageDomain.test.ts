import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import { daysListed, listingAgeMessage } from '../domain/listingAge';
import { propertySeoText } from '../domain/propertySeo';
import { shareText } from '../domain/shareText';
import { isBeforeToday, isRentedUntilInPast } from '../domain/rentalStatus';
import { otherAgentListings } from '../domain/agentListings';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 2, 22, 12);
const home = (extra: Partial<Property> = {}) => ({
  id: 'p1', status: 'active', listingType: 'sale', title: 'Sea flat', price: 120_000, beds: 2, baths: 1, sqft: 60,
  city: 'Durrës', country: 'Albania', propertyType: 'apartment', description: '', sellerId: 's1', ...extra,
}) as Property;
const labels = { listingAction: 'Sale', perMonth: '/mo' };

describe('listing age', () => {
  it('counts whole days from a number or an ISO date', () => {
    expect(daysListed(NOW - 3.5 * DAY, NOW)).toBe(3);
    expect(daysListed(new Date(NOW - 8 * DAY).toISOString(), NOW)).toBe(8);
    expect(daysListed(undefined, NOW)).toBeNull();
    expect(daysListed('not a date', NOW)).toBeNull();
  });

  it('says today, yesterday, days, weeks or months', () => {
    expect(listingAgeMessage(0)).toEqual({ key: 'property:listing.listedToday' });
    expect(listingAgeMessage(1)).toEqual({ key: 'property:listing.listedYesterday' });
    expect(listingAgeMessage(6)).toEqual({ key: 'property:listing.listedDaysAgo', values: { days: 6 } });
    expect(listingAgeMessage(7)).toEqual({ key: 'property:listing.listedWeeksAgo', values: { weeks: 1 } });
    expect(listingAgeMessage(29)).toEqual({ key: 'property:listing.listedWeeksAgoPlural', values: { weeks: 4 } });
    expect(listingAgeMessage(45)).toEqual({ key: 'property:listing.listedMonthsAgo', values: { months: 1 } });
    expect(listingAgeMessage(null)).toBeNull();
  });
});

describe('listing SEO text', () => {
  it('uses the title and the full description, with a slice of the listing text', () => {
    const seo = propertySeoText(home({ description: 'x'.repeat(200) }), labels);
    expect(seo.title).toBe('Sea flat – Durrës, Albania');
    expect(seo.description).toMatchObject({ key: 'property:seo.description', values: { defaultValue: '2 bedroom, 1 bathroom apartment for Sale in Durrës, Albania. 60m² for €120,000.' } });
    expect(seo.descriptionSuffix).toBe(` ${'x'.repeat(120)}`);
    expect(seo).toMatchObject({ noindex: false, showAds: true });
  });

  it('builds a title and a short description from what an untitled listing has', () => {
    const seo = propertySeoText(home({ title: '', beds: 0, baths: 0, sqft: 0, propertyType: 'garage' as Property['propertyType'], listingType: 'rent', price: 90 }), { ...labels, listingAction: 'Rent' });
    expect(seo.title).toMatchObject({ key: 'property:seo.title', values: { defaultValue: 'Garage for Rent in Durrës, Albania - €90/mo' } });
    expect(seo.description).toBe('garage for Rent in Durrës, Albania · €90/mo.');
  });

  it('keeps imported and off-market listings out of the index, and ads off imported ones', () => {
    expect(propertySeoText(home({ source: 'x' } as Partial<Property>), labels)).toMatchObject({ noindex: true, showAds: false });
    expect(propertySeoText(home({ status: 'rented' }), labels)).toMatchObject({ noindex: true, showAds: true });
  });
});

describe('share text', () => {
  it('lists rooms for buildings and the area', () => {
    expect(shareText(home({ beds: 1, baths: 2, livingRooms: 2 })))
      .toBe('Check out this property: 1 bedroom, 2 bathrooms, 2 living rooms, 60m². See the 3D map tour and full details.');
    expect(shareText(home({ propertyType: 'land', sqft: 500 }))).toBe('Check out this property: 500m². See the 3D map tour and full details.');
  });
});

describe('rented-until dates', () => {
  it('flags a past day in the form (UTC) and in the save handler (local days)', () => {
    expect(isRentedUntilInPast('2026-03-21', NOW)).toBe(true);
    expect(isRentedUntilInPast('2026-03-22', NOW)).toBe(false);
    expect(isRentedUntilInPast('', NOW)).toBe(false);
    expect(isBeforeToday('2026-03-01', NOW)).toBe(true);
    expect(isBeforeToday('2026-04-01', NOW)).toBe(false);
  });
});

describe("the agent's other listings", () => {
  it('lists up to six other active listings of the same agent', () => {
    const agentHome = home({ seller: { type: 'agent', name: 'A', phone: '' } });
    const others = Array.from({ length: 8 }, (_, i) => home({ id: `o${i}` }));
    const all = [agentHome, ...others, home({ id: 'sold', status: 'sold' }), home({ id: 'x', sellerId: 'other' })];
    expect(otherAgentListings(all, agentHome).map(p => p.id)).toEqual(['o0', 'o1', 'o2', 'o3', 'o4', 'o5']);
    expect(otherAgentListings(all, home())).toEqual([]);
  });
});
