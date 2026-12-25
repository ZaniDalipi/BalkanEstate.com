process.env.SKIP_TEST_DB = 'true';

import { readProfile, readPublicKey, readRoleChange, readSignup } from '../domain/accountFields';
import { ATTEMPT_POLICIES, waitAfter } from '../domain/attemptPolicy';

const signup = { email: ' New.Person@Example.com ', name: 'Ana Šarić', phone: '+383 44 123-456' };

describe('what an account may say about itself', () => {
  it('reads a registration and leaves every other field behind', () => {
    const read = readSignup({
      ...signup, role: 'super_admin', isEmailVerified: true, licenseVerified: true, credits: 999,
      subscription: { tier: 'agency_owner' }, activeListingsLimit: 9999, isSubscribed: true,
    });
    expect(Object.keys(read).filter((key) => read[key as keyof typeof read] !== undefined).sort()).toEqual(['email', 'name', 'phone']);
    expect(read).toMatchObject({ email: 'new.person@example.com', name: 'Ana Šarić', phone: '+38344123456' });
  });

  it.each([{ email: { $ne: null } }, { name: ['x'] }, { phone: '044 123 456' }, { phone: '+383 44 123 4567' }])('refuses %j', (wrong) => {
    expect(() => readSignup({ ...signup, ...wrong })).toThrow();
  });

  it('reads a profile without role, verification or agency', () => {
    const read = readProfile({ name: 'Ana', role: 'admin', agencyId: 'x', licenseVerified: true, featured: true });
    expect(JSON.parse(JSON.stringify(read))).toEqual({ name: 'Ana' });
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', '//evil.example/x.png', 'https://a.example/"onerror=x'])('refuses %s as a photo address', (avatarUrl) => {
    expect(() => readProfile({ avatarUrl })).toThrow();
  });

  it('keeps an emptied address and a normal photo', () => {
    expect(readProfile({ address: '', avatarUrl: 'https://img.example/a.webp' })).toMatchObject({ address: '', avatarUrl: 'https://img.example/a.webp' });
  });

  it('does not take a role from the fields of a role change', () => {
    expect(readRoleChange({ role: 'admin', languages: ['Shqip'] })).not.toHaveProperty('role');
  });

  it('takes a public key and refuses a private one', () => {
    expect(readPublicKey('{"kty":"RSA","n":"abc"}')).toBe('{"kty":"RSA","n":"abc"}');
    expect(readPublicKey('{"kty":"RSA","n":"abc","d":"private"}')).toBeNull();
    expect(readPublicKey('not json')).toBeNull();
    expect(readPublicKey({ kty: 'RSA' })).toBeNull();
  });
});

describe('waiting times', () => {
  it('grow with every further failure and then stay', () => {
    const policy = ATTEMPT_POLICIES['login.source'];
    expect([1, 5, 6, 7, 8, 9, 10, 11, 50].map((count) => waitAfter(policy, count) / 60_000)).toEqual([0, 0, 1, 5, 10, 15, 30, 45, 45]);
  });
});
