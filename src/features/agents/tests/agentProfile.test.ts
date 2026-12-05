import { describe, expect, it } from 'vitest';
import type { Agent, Property } from '@/src/shared/types';
import {
  agencyNameOf, agentSellerId, appraisalMessage, editFormFrom, editFormProblem, hasValidBalkanCoordinates,
  isProfileOwner, marketInsightsOf, mergeAgentProperties, nearbyAgents, sanitizeEditForm, withListItem, withoutListItem,
} from '../domain/agentProfile';

const prop = (id: string, extra: Partial<Property> = {}) => ({ id, price: 0, status: 'active', sellerId: 'u1', ...extra }) as Property;

describe('agent profile rules', () => {
  it('an independent agent has no agency name', () => {
    expect(agencyNameOf({ agencyName: 'Drita' })).toBe('Drita');
    expect(agencyNameOf({ agencyName: 'Independent Agent' })).toBe(false);
  });

  it('map positions must be set, not (0,0), and in the Balkans', () => {
    expect(hasValidBalkanCoordinates(41.3, 19.8)).toBe(true);
    expect(hasValidBalkanCoordinates(0, 0)).toBe(false);
    expect(hasValidBalkanCoordinates(51.5, -0.1)).toBe(false);
    expect(hasValidBalkanCoordinates(undefined, 19)).toBe(false);
  });

  it('the owner matches by either id; conversations go to the user first', () => {
    expect(isProfileOwner({ _id: 'u1' }, { id: 'a1', userId: 'u1' })).toBe(true);
    expect(isProfileOwner({ id: 'u9' }, { id: 'a1', userId: 'u1' })).toBe(false);
    expect(isProfileOwner(null, { id: 'a1', userId: 'u1' })).toBe(false);
    expect(agentSellerId({ id: 'a1', agentId: 'A-1', userId: 'u1' })).toBe('u1');
    expect(agentSellerId({ id: 'a1', agentId: 'A-1' })).toBe('A-1');
  });

  it('merges loaded listings with the agent\'s ones already on the page, without duplicates', () => {
    const merged = mergeAgentProperties([prop('p1')], [prop('p1'), prop('p2'), prop('p3', { sellerId: 'other' })], { id: 'a1', userId: 'u1' });
    expect(merged.map(p => p.id)).toEqual(['p1', 'p2']);
  });

  it('market insights from real listings, with the profile\'s figures as fallback', () => {
    const day = 24 * 60 * 60 * 1000;
    const insights = marketInsightsOf([
      prop('s', { status: 'sold', price: 100, createdAt: day, soldAt: 11 * day } as Partial<Property>),
      prop('a', { price: 300 }),
    ], { averageprice: 999, propertiesSold: 7 });
    expect(insights).toMatchObject({ avgPrice: 200, avgDaysToSell: 10, totalSold: 1, totalActive: 1, priceRange: { min: 100, max: 300 }, hasRealSalesData: true });
    expect(marketInsightsOf([], { averageprice: 999, propertiesSold: 7 })).toMatchObject({ avgPrice: 999, totalSold: 7, priceRange: null });
  });

  it('the edit form: problems, trimming and list items', () => {
    const form = editFormFrom({});
    expect(editFormProblem({ ...form, bio: 'x'.repeat(5001) })).toEqual({ kind: 'bioTooLong' });
    expect(editFormProblem({ ...form, facebookUrl: 'facebook.com/me' })).toEqual({ kind: 'invalidUrl', field: 'Facebook' });
    expect(editFormProblem({ ...form, websiteUrl: 'https://a.test' })).toBeNull();
    expect(sanitizeEditForm({ ...form, bio: ' hi ', languages: ['en', ' '] })).toMatchObject({ bio: 'hi', languages: ['en'] });
    const withEn = withListItem(form, 'languages', ' en ');
    expect(withEn.languages).toEqual(['en']);
    expect(withListItem(withEn, 'languages', 'en')).toBe(withEn);
    expect(withoutListItem(withEn, 'languages', 0).languages).toEqual([]);
  });

  it('the appraisal request message', () => {
    expect(appraisalMessage({ address: 'Rr. 1', propertyType: 'flat', notes: '' }))
      .toBe('Property Appraisal Request:\n\nAddress: Rr. 1\nProperty Type: flat\nNotes: No additional notes');
  });

  it('nearby agents: others in the same city or country, at most 4', () => {
    const me = { id: 'a1', userId: 'u1', city: 'Tirana', country: 'Albania' };
    const others = ['b', 'c', 'd', 'e', 'f'].map(id => ({ id, userId: `u-${id}`, city: 'Durres', country: 'Albania' }) as Agent);
    expect(nearbyAgents([me as Agent, ...others], me)).toHaveLength(4);
  });
});
