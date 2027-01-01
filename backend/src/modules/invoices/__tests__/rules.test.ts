process.env.SKIP_TEST_DB = 'true';
import { isIban, readableIban } from '../domain/iban';
import { invoiceNumber, splitVat } from '../domain/invoice';
import { refundVerdict } from '../../billing/domain/refundPolicy';
import { ownershipProblem } from '../../billing/domain/codeRules';

const DAY = 86_400_000;

describe('bank account', () => {
  it('finds a wrong digit', () => {
    expect(isIban('MK07 2501 2000 0058 984')).toBe(true);
    expect(isIban('DE89 3704 0044 0532 0130 00')).toBe(true);
    expect(isIban('DE89 3704 0044 0532 0130 01')).toBe(false);
    for (const wrong of ['', '1234', 'DE89']) expect(isIban(wrong)).toBe(false);
    expect(readableIban('DE89370400440532013000')).toBe('DE89 3704 0044 0532 0130 00');
  });
});

describe('amounts and numbers', () => {
  it('always adds up to what was paid', () => {
    expect(splitVat(2500, 18)).toEqual({ netMinor: 2119, vatMinor: 381 });
    expect(splitVat(2500, 0)).toEqual({ netMinor: 2500, vatMinor: 0 });
    expect(invoiceNumber(2027, 12)).toBe('BE-2027-0012');
  });
});

describe('refund policy', () => {
  const boughtAt = new Date('2027-01-01T10:00:00Z');
  const verdict = (days: number, more: Partial<Parameters<typeof refundVerdict>[0]> = {}) =>
    refundVerdict({ paidMinor: 2500, boughtAt, billingPeriod: 'monthly', paidBefore: false, refundedBefore: false, ...more }, new Date(+boughtAt + days * DAY));

  it('gives a month 7 days and a year 30', () => {
    expect(verdict(7)).toEqual({ possible: true, until: new Date(+boughtAt + 7 * DAY) });
    expect(verdict(8)).toMatchObject({ possible: false, reason: 'too_late' });
    expect(verdict(30, { billingPeriod: 'yearly' }).possible).toBe(true);
    expect(verdict(31, { billingPeriod: 'yearly' })).toMatchObject({ reason: 'too_late' });
  });
  it('covers the first purchase, once, and never a free plan', () => {
    expect(verdict(1, { paidBefore: true })).toMatchObject({ reason: 'not_first_purchase' });
    expect(verdict(1, { refundedBefore: true })).toMatchObject({ reason: 'refunded_before' });
    expect(verdict(1, { paidMinor: 0 })).toEqual({ possible: false, reason: 'nothing_paid' });
  });
});

describe('a code for one plan', () => {
  it('does not start a dearer plan, but knows both names of its own', () => {
    expect(ownershipProblem({ onlyPlan: 'pro_monthly' }, 'a', 'pro_yearly')?.code).toBe('CODE_OTHER_PRODUCT');
    expect(ownershipProblem({ onlyPlan: 'pro_monthly' }, 'a', 'seller_pro_monthly')).toBeNull();
  });
});
