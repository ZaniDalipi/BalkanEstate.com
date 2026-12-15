import { describe, expect, it } from 'vitest';
import { ownsResidence, salesPhone } from '../domain/salesPhone';

describe('salesPhone', () => {
  it('prefers the residence sales contact', () => {
    expect(salesPhone({ contact: { phone: '+389 70 111 222' }, builder: { name: 'B', phone: '+389 2 333 444' } })).toBe('+389 70 111 222');
  });

  it('falls back to the builder or agency number', () => {
    expect(salesPhone({ contact: { name: 'Ana' }, builder: { name: 'B', phone: ' +389 2 333 444 ' } })).toBe('+389 2 333 444');
  });

  it('skips a number that cannot be dialled', () => {
    expect(salesPhone({ contact: { phone: '12' }, builder: { name: 'B', phone: '+389 2 333 444' } })).toBe('+389 2 333 444');
  });

  it('is undefined without any number', () => {
    expect(salesPhone({ builder: { name: 'B' } })).toBeUndefined();
    expect(salesPhone(undefined)).toBeUndefined();
  });
});

describe('ownsResidence', () => {
  const d = { ownerId: 'u1', agencyId: 'a1' };

  it('knows the owner by either id', () => {
    expect(ownsResidence(d, { id: 'u1' })).toBe(true);
    expect(ownsResidence(d, { id: 'x', _id: 'u1' })).toBe(true);
  });

  it('knows a member of the owning agency', () => {
    expect(ownsResidence(d, { id: 'x', agencyId: 'a1' })).toBe(true);
    expect(ownsResidence({ ownerId: 'a2' }, { id: 'x', agencyId: 'a2' })).toBe(true);
  });

  it('is false for anyone else or nobody', () => {
    expect(ownsResidence(d, { id: 'x' })).toBe(false);
    expect(ownsResidence(d, null)).toBe(false);
  });
});
