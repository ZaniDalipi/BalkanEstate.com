process.env.SKIP_TEST_DB = 'true';

import { createRecoveryCodes, hashRecoveryCode, readRecoveryCode, RECOVERY_CODE_COUNT } from '../domain/recoveryCodes';
import { mayResetSecondStep, needsSecondStep } from '../domain/secondStepPolicy';
import { codeForStep, createTotpSecret, matchingStep, otpauthUrl, stepAt, toBase32 } from '../domain/totp';

describe('codes of an authenticator app', () => {
  const secret = toBase32(Buffer.from('12345678901234567890'));

  // The examples of RFC 6238, appendix B, last six digits.
  it.each([[59, '287082'], [1111111109, '081804'], [1111111111, '050471'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']])(
    'at second %i it is %s', (second, code) => expect(codeForStep(secret, stepAt(second * 1000))).toBe(code));

  it('also takes the code before and after, and no other', () => {
    const now = 1_700_000_000_000;
    const step = stepAt(now);
    for (const near of [-1, 0, 1]) expect(matchingStep(secret, codeForStep(secret, step + near), now)).toBe(step + near);
    for (const far of [-3, -2, 2, 3]) expect(matchingStep(secret, codeForStep(secret, step + far), now)).toBeNull();
  });

  it.each(['', '12345', '1234567', 'abcdef', '12 456', '１２３４５６'])('refuses %j', (typed) => expect(matchingStep(secret, typed, 0)).toBeNull());

  it('makes a new secret every time and puts it in the QR address', () => {
    const made = createTotpSecret();
    expect(made).toMatch(/^[A-Z2-7]{32}$/);
    expect(createTotpSecret()).not.toBe(made);
    const url = new URL(otpauthUrl(made, 'a+b@example.test'));
    expect(url.protocol).toBe('otpauth:');
    expect(url.searchParams.get('secret')).toBe(made);
    expect(decodeURIComponent(url.pathname)).toContain('BalkanEstateAI:a+b@example.test');
  });
});

describe('recovery codes', () => {
  it('are ten different ones that can be typed in any style', () => {
    const codes = createRecoveryCodes();
    expect(new Set(codes).size).toBe(RECOVERY_CODE_COUNT);
    for (const code of codes) expect(code).toMatch(/^([2-9A-HJ-NP-Z]{4}-){2}[2-9A-HJ-NP-Z]{4}$/);
    expect(hashRecoveryCode('u1', ` ${codes[0].toLowerCase().replace(/-/g, ' ')} `)).toBe(hashRecoveryCode('u1', codes[0]));
    expect(hashRecoveryCode('u2', codes[0])).not.toBe(hashRecoveryCode('u1', codes[0]));
  });

  it.each(['', '123456', 'ABCD-EFGH', 'ABCD-EFGH-JKL0', 'ABCD-EFGH-JKLM-NPQR'])('%j is none', (typed) => expect(readRecoveryCode(typed)).toBeNull());
});

describe('who needs the second step, and who may reset it', () => {
  it('admins do, others do not', () => {
    expect(['admin', 'super_admin', 'buyer', 'private_seller', 'agent'].filter((role) => needsSecondStep({ role }))).toEqual(['admin', 'super_admin']);
  });

  const chief = { id: 'a'.repeat(24), role: 'super_admin' };
  const other = (role: string) => ({ id: 'b'.repeat(24), role });
  it.each([
    ['a super admin for an admin', chief, other('admin'), true],
    ['a super admin for another super admin', chief, other('super_admin'), true],
    ['a super admin for themselves', chief, chief, false],
    ['an admin for another admin', other('admin'), chief, false],
    ['a super admin for a buyer', chief, other('buyer'), false],
  ])('%s: %s', (_name, actor, target, allowed) => expect(mayResetSecondStep(actor, target).allowed).toBe(allowed));
});
