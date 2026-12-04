import { describe, expect, it } from 'vitest';
import {
  buildCreatePayload, buildUpdatePayload, emptyListingValues, firstInvalidField, requiredMessageKey,
  toggledPaymentMethods, withUniqueItem,
} from '../domain/listingForm';

const filled = () => {
  const values = emptyListingValues('+38344123456', '');
  values.formData = { ...values.formData, name: 'Drita', category: 'cleaning', country: 'Kosovo', city: 'Prishtina' };
  return values;
};

describe('firstInvalidField', () => {
  it('asks for name, category, phone, country, city in that order', () => {
    const v = emptyListingValues();
    expect(firstInvalidField(v.formData, '')).toBe('name');
    v.formData.name = 'Drita';
    expect(firstInvalidField(v.formData, '')).toBe('category');
    v.formData.category = 'cleaning';
    expect(firstInvalidField(v.formData, '12345')).toBe('contactPhone');
    expect(firstInvalidField(v.formData, '123456')).toBe('country');
    v.formData.country = 'Kosovo';
    expect(firstInvalidField(v.formData, '123456')).toBe('city');
    v.formData.city = 'Prishtina';
    expect(firstInvalidField(v.formData, '123456')).toBeNull();
  });

  it('names the message of each field', () => {
    expect(requiredMessageKey('contactPhone')).toBe('form.errors.phoneRequired');
    expect(requiredMessageKey('city')).toBe('form.errors.cityRequired');
  });
});

describe('list editing', () => {
  it('adds a trimmed new item while there is room', () => {
    expect(withUniqueItem(['a'], ' b ', 3)).toEqual(['a', 'b']);
    expect(withUniqueItem(['a'], 'a', 3)).toBeNull();
    expect(withUniqueItem(['a'], '  ', 3)).toBeNull();
    expect(withUniqueItem(['a', 'b', 'c'], 'd', 3)).toBeNull();
  });

  it('switches payment methods, at most ten on', () => {
    expect(toggledPaymentMethods(['cash'], 'cash')).toEqual([]);
    expect(toggledPaymentMethods(undefined, 'cash')).toEqual(['cash']);
    expect(toggledPaymentMethods(Array(10).fill('card'), 'cash')).toBeNull();
  });
});

describe('payloads', () => {
  it('create sends only what is filled', () => {
    expect(buildCreatePayload(filled())).toEqual({
      listingType: 'business', name: 'Drita', category: 'cleaning', contactPhone: '+38344123456', city: 'Prishtina', country: 'Kosovo',
    });
  });

  it('update sends every field, cleared ones empty', () => {
    expect(buildUpdatePayload({ ...filled(), isActive: false })).toEqual({
      listingType: 'business', name: 'Drita', category: 'cleaning', contactPhone: '+38344123456', city: 'Prishtina', country: 'Kosovo',
      isActive: false, customCategory: '', description: '', services: [], contactEmail: '', website: '', address: '',
      whatsapp: '', viber: '', languages: [], yearEstablished: undefined, licenseNumber: '', serviceAreas: [],
      priceRange: undefined, paymentMethods: [], socialMedia: {}, businessHours: {},
    });
  });

  it('sends the custom category only for "other"', () => {
    const v = filled();
    v.formData.customCategory = ' Solar ';
    expect(buildCreatePayload(v).customCategory).toBeUndefined();
    v.formData.category = 'other';
    expect(buildCreatePayload(v).customCategory).toBe('Solar');
    expect(buildUpdatePayload({ ...v, isActive: true }).customCategory).toBe('Solar');
  });
});
