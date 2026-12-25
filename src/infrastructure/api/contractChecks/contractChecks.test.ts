/**
 * The development-time contract check: which values it flags, which it lets
 * through, and that each problem is reported once.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findContractProblems, MAX_OBJECTS } from './findContractProblems';
import { endpointKey, reportContractProblems, resetReported } from './reportContractProblems';

const listing = (extra: Record<string, unknown> = {}) => ({
  id: 'AbCdEfGh12345678',
  propertyType: 'apartment',
  price: 100000,
  listingType: 'sale',
  status: 'active',
  images: [{ url: 'https://x.test/a.jpg', tag: 'kitchen' }],
  ...extra,
});

describe('findContractProblems', () => {
  it('passes a listing whose values are all in the contract', () => {
    expect(findContractProblems({ properties: [listing()], total: 1 })).toEqual([]);
  });

  it('flags a value outside a list, inside arrays, and a raw id', () => {
    const problems = findContractProblems({
      properties: [listing({ id: '64b7f0c2a1b2c3d4e5f60718', status: 'archived', images: [{ url: 'u', tag: 'selfie' }] })],
    });
    expect(problems).toEqual([
      { kind: 'listing', field: 'id', value: '64b7f0c2a1b2c3d4e5f60718', expected: 'PUBLIC_ID_PATTERN' },
      { kind: 'listing', field: 'status', value: 'archived', expected: 'PROPERTY_STATUSES' },
      { kind: 'listing', field: 'images[].tag', value: 'selfie', expected: 'PROPERTY_IMAGE_TAGS' },
    ]);
  });

  it('lets absent, null and empty optional fields through', () => {
    expect(findContractProblems(listing({ rentPeriod: null, furnishing: undefined, orientation: '' }))).toEqual([]);
  });

  it('reads nested paths and other kinds of record', () => {
    const problems = findContractProblems({
      user: { email: 'a@example.test', role: 'buyer', availableRoles: ['buyer', 'landlord'], subscription: { tier: 'gold' } },
      article: { slug: 's', excerpt: 'e', category: 'news', author: { gender: 'x' } },
      development: { ownerType: 'user', slug: 'd', category: 'castle', status: 'published' },
      units: [{ unitNumber: 'A1', availability: 'gone' }],
      business: { contactPhone: '1', services: [], category: 'plumbing', paymentMethods: ['cash', 'barter'] },
    });
    expect(problems.map((p) => `${p.kind}.${p.field}=${p.value}`).sort()).toEqual([
      'article.author.gender=x',
      'article.category=news',
      'business listing.paymentMethods[]=barter',
      'residence unit.availability=gone',
      'residence.category=castle',
      'user.availableRoles[]=landlord',
      'user.subscription.tier=gold',
    ]);
  });

  it('flags a value that is not a string', () => {
    expect(findContractProblems(listing({ status: 3 }))).toEqual([
      { kind: 'listing', field: 'status', value: '3', expected: 'PROPERTY_STATUSES' },
    ]);
  });

  it('stops after MAX_OBJECTS objects', () => {
    // No photos: each photo is an object of its own and would count too.
    const many = Array.from({ length: MAX_OBJECTS + 10 }, () => listing({ status: 'bad', images: undefined }));
    expect(findContractProblems(many)).toHaveLength(MAX_OBJECTS);
  });
});

describe('reportContractProblems', () => {
  afterEach(() => {
    resetReported();
    vi.restoreAllMocks();
  });

  it('names ids and drops the query in the endpoint', () => {
    expect(endpointKey('/properties/AbCdEfGh12345678?x=1')).toBe('/properties/:id');
    expect(endpointKey('/agents/64b7f0c2a1b2c3d4e5f60718/reviews')).toBe('/agents/:id/reviews');
  });

  it('warns once per endpoint, field and value', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const body = { properties: [listing({ status: 'archived' }), listing({ status: 'archived' })] };
    expect(reportContractProblems('GET', '/properties?page=1', body)).toBe(1);
    expect(reportContractProblems('GET', '/properties?page=2', body)).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toBe(
      '[contract] GET /properties: listing.status is "archived", which is not in PROPERTY_STATUSES (backend/src/contracts)',
    );
  });
});
