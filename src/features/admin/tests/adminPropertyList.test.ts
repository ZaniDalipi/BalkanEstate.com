import { describe, expect, it } from 'vitest';
import { pinState, propertyPageParams, propertyUpdateBody, emptyPropertyEditForm } from '@/src/features/admin/domain/adminPropertyList';

describe('admin property list rules', () => {
  it('sorts a map pin into valid, unset and invalid', () => {
    expect([pinState(42, 18), pinState(-90, 180), pinState(0, 0), pinState(91, 0), pinState(0, 5), pinState(NaN, 0)])
      .toEqual(['valid', 'valid', 'unset', 'invalid', 'valid', 'invalid']);
  });

  it('leaves out "all" filters and an empty search', () => {
    expect(propertyPageParams(3, { status: 'all', type: 'all', promoted: 'all', search: '' }).toString()).toBe('page=3&limit=15');
    expect(propertyPageParams(1, { status: 'sold', type: 'land', promoted: 'false', search: 'x y' }).toString())
      .toBe('page=1&limit=15&status=sold&propertyType=land&isPromoted=false&search=x+y');
  });

  it('never sends the price, and the pin only when asked', () => {
    const form = { ...emptyPropertyEditForm(2026), price: 9, lat: 1, lng: 2 };
    expect(propertyUpdateBody(form, true)).toMatchObject({ lat: 1, lng: 2 });
    expect(propertyUpdateBody(form, false)).not.toHaveProperty('lat');
    expect(propertyUpdateBody(form, true)).not.toHaveProperty('price');
  });
});
