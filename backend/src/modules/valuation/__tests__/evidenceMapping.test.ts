process.env.SKIP_TEST_DB = 'true';

import { listingArea, listingToEvidence, type ListingDoc } from '../infrastructure/evidenceMapping';
import { parseValuationRequest } from '../domain/valuationInput';

const doc = (over: Partial<ListingDoc>): ListingDoc => ({ _id: 'abc', propertyType: 'apartment', status: 'active', price: 140_000, sqft: 70, lat: 41.99, lng: 21.42, city: 'Skopje', ...over });

describe('listing → evidence', () => {
  it('reads sqft as square metres for apartments', () => {
    expect(listingArea(doc({}))).toEqual({ areaSqm: 70, basis: 'total' });
    expect(listingArea(doc({ netArea: 64 }))).toEqual({ areaSqm: 64, basis: 'internal' });
  });

  it('never divides a house price by its plot: sqft alone leaves the basis unknown', () => {
    expect(listingArea(doc({ propertyType: 'house', sqft: 600, landArea: 600 })).basis).toBe('unknown');
    expect(listingArea(doc({ propertyType: 'house', sqft: 600, landArea: 600, buildingArea: 180 }))).toEqual({ areaSqm: 180, basis: 'building', landAreaSqm: 600 });
  });

  it('treats a sold-marked listing as a historical asking price, never a transaction', () => {
    const ev = listingToEvidence(doc({ status: 'sold', soldAt: new Date('2026-01-01') }), 'MK');
    expect(ev.category).toBe('HISTORICAL_LISTING');
    expect(ev.transactionDate).toBeUndefined();
  });

  it('maps canonical city ids from any spelling and keeps unknowns unknown', () => {
    const ev = listingToEvidence(doc({ city: 'Скопје', parking: 0 }), 'MK');
    expect(ev.cityId).toBe('mk-skopje');
    expect(ev.hasParking).toBeNull();
    expect(ev.hasElevator).toBeNull();
  });

  it('flags test listings and rentals', () => {
    expect(listingToEvidence(doc({ title: 'TEST listing please ignore' }), 'MK').isTest).toBe(true);
    expect(listingToEvidence(doc({ listingType: 'rent' }), 'MK').listingType).toBe('rent');
  });
});

describe('valuation input', () => {
  const now = new Date('2026-12-01');
  const base = { location: { country: 'Kosovo', city: 'Prishtinë', lat: 42.66, lng: 21.16 }, propertyType: 'apartment', details: { areaSqm: 80 } };

  it('keeps unknown answers as null, never false', () => {
    const r = parseValuationRequest({ ...base, details: { areaSqm: 80, hasElevator: 'unknown' } }, now);
    expect(r.ok && r.value.subject.hasElevator).toBeNull();
    expect(r.ok && r.value.subject.cityId).toBe('xk-pristina');
  });

  it('rejects an apartment area that looks like square feet', () => {
    const r = parseValuationRequest({ ...base, details: { areaSqm: 2500 } }, now);
    expect(r).toMatchObject({ ok: false, field: 'areaSqm' });
  });

  it('does not let an approximate location claim to be exact, nor a country outside the markets', () => {
    expect(parseValuationRequest({ ...base, location: { country: 'Kosovo', city: 'Prishtinë', precision: 'exact' } }, now)).toMatchObject({ ok: false, field: 'precision' });
    expect(parseValuationRequest({ ...base, location: { country: 'Italy', city: 'Rome' } }, now)).toMatchObject({ ok: false, field: 'country' });
  });

  it('separates selling intent from the subject the engine sees', () => {
    const r = parseValuationRequest({ ...base, sellingIntent: 'ready' }, now);
    expect(r.ok && r.value.sellingIntent).toBe('ready');
    expect(r.ok && JSON.stringify(r.value.subject)).not.toContain('ready');
  });
});
