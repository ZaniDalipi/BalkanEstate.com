import { describe, it, expect } from 'vitest';
import { EMPTY_DRAFT, fieldsFor, toRequestBody, validateStep, type WizardDraft } from '../../domain/wizard';
import { areaSqmOf } from '../../domain/legacyArea';

const draft = (p: Partial<WizardDraft>): WizardDraft => ({ ...EMPTY_DRAFT, ...p });

describe('wizard steps', () => {
  it('requires a country and a city', () => {
    expect(validateStep('location', draft({}), 2026)?.field).toBe('countryCode');
    expect(validateStep('location', draft({ countryCode: 'MK' }), 2026)?.field).toBe('city');
    expect(validateStep('location', draft({ countryCode: 'MK', city: 'Ohrid' }), 2026)).toBeNull();
  });

  it('asks for building area for homes and plot area for land', () => {
    expect(validateStep('details', draft({ propertyType: 'apartment' }), 2026)?.field).toBe('areaSqm');
    expect(validateStep('details', draft({ propertyType: 'residential-land' }), 2026)?.field).toBe('landAreaSqm');
    expect(validateStep('details', draft({ propertyType: 'residential-land', landAreaSqm: '600' }), 2026)).toBeNull();
  });

  it('flags an apartment area that looks like square feet', () => {
    expect(validateStep('details', draft({ propertyType: 'apartment', areaSqm: '2500' }), 2026)?.key).toBe('v2.errors.areaUnit');
  });

  it('checks years and floors against each other', () => {
    const base = { propertyType: 'apartment' as const, areaSqm: '70' };
    expect(validateStep('details', draft({ ...base, yearBuilt: '2040' }), 2026)?.field).toBe('yearBuilt');
    expect(validateStep('details', draft({ ...base, yearBuilt: '2000', renovationYear: '1990' }), 2026)?.field).toBe('renovationYear');
    expect(validateStep('details', draft({ ...base, floor: '9', totalFloors: '5' }), 2026)?.field).toBe('floor');
    expect(validateStep('details', draft({ ...base, areaSqm: '72,5', yearBuilt: '2000', renovationYear: '2020' }), 2026)).toBeNull();
  });

  it('shows only the fields that fit the type', () => {
    expect(fieldsFor('apartment')).toContain('hasElevator');
    expect(fieldsFor('house')).toContain('landAreaSqm');
    expect(fieldsFor('house')).not.toContain('hasElevator');
    expect(fieldsFor('residential-land')).toEqual(['landAreaSqm', 'views']);
  });
});

describe('request body', () => {
  it('sends unknown answers as null, never as false, and drops fields of other types', () => {
    const body = toRequestBody(draft({
      countryCode: 'MK', city: 'Skopje', propertyType: 'apartment', areaSqm: '64,5', hasParking: null, hasElevator: false, hasPool: true,
    }), 'mk') as { details: Record<string, unknown>; location: Record<string, unknown> };
    expect(body.details.areaSqm).toBe(64.5);
    expect(body.details.hasParking).toBeNull();
    expect(body.details.hasElevator).toBe(false);
    expect(body.details.hasPool).toBeUndefined();
    expect(body.location.precision).toBe('city');
  });

  it('keeps the chosen precision only when a pin was placed', () => {
    const pinned = toRequestBody(draft({ countryCode: 'AL', city: 'Tirana', lat: 41.32, lng: 19.82, precision: 'exact' }), 'sq') as { location: Record<string, unknown> };
    expect(pinned.location).toMatchObject({ lat: 41.32, lng: 19.82, precision: 'exact' });
  });
});

describe('legacy area adapter', () => {
  it('reads V1 sqft as square metres without conversion', () => {
    expect(areaSqmOf({ sqft: 85 })).toBe(85);
    expect(areaSqmOf({ areaSqm: 90, sqft: 85 })).toBe(90);
    expect(areaSqmOf({ sqft: 0 })).toBeNull();
  });
});
