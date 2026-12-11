import { describe, it, expect } from 'vitest';
import { calculateMortgage } from '../../domain/mortgage';
import { annuityPayment, principalFromPayment, remainingBalance } from '../../domain/loanMath';
import { compareTerms } from '../../domain/termComparison';

const reference = { propertyPrice: 132000, downPayment: 26400, annualRatePct: 3.2, months: 300 };

describe('calculateMortgage — reference case', () => {
  const r = calculateMortgage(reference);
  it('splits the price into own money and loan', () => {
    expect(r.downPayment).toBe(26400);
    expect(r.principal).toBe(105600);
    expect(r.downPayment + r.principal).toBe(r.propertyPrice);
    expect(r.downPaymentPct).toBeCloseTo(20, 10);
  });
  it('computes the instalment and totals', () => {
    expect(r.monthlyPayment).toBeCloseTo(511.82100483, 7);
    expect(r.totalBankRepayment).toBeCloseTo(153546.30144901, 5);
    expect(r.totalInterest).toBeCloseTo(47946.30144901, 5);
    expect(r.totalPurchaseCost).toBeCloseTo(179946.30144901, 5);
    expect(r.totalBankRepayment).toBeCloseTo(r.principal + r.totalInterest, 6);
  });
});

describe('repayment periods for 105 600 € at 3.2%', () => {
  const cases: Array<[number, number, number]> = [
    [15, 739.45, 27501.85], [20, 596.28, 37508.15], [25, 511.82, 47946.30], [30, 456.69, 58806.60],
  ];
  it.each(cases)('%i years', (years, payment, interest) => {
    const r = calculateMortgage({ propertyPrice: 105600, downPayment: 0, annualRatePct: 3.2, months: years * 12 });
    expect(r.monthlyPayment).toBeCloseTo(payment, 2);
    expect(r.totalInterest).toBeCloseTo(interest, 1);
  });

  it('a longer period lowers the instalment and raises the interest', () => {
    const rows = compareTerms({ ...reference, months: 300 });
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].result.monthlyPayment).toBeLessThan(rows[i - 1].result.monthlyPayment);
      expect(rows[i].result.totalInterest).toBeGreaterThan(rows[i - 1].result.totalInterest);
    }
    const selected = rows.find((x) => x.isSelected);
    expect(selected?.years).toBe(25);
    expect(selected?.diffMonthly).toBe(0);
  });
});

describe('special cases', () => {
  it('zero interest divides the principal evenly', () => {
    const r = calculateMortgage({ propertyPrice: 120000, downPayment: 0, annualRatePct: 0, months: 240 });
    expect(r.monthlyPayment).toBe(500);
    expect(r.totalInterest).toBe(0);
  });
  it('zero down payment borrows the whole price', () => {
    expect(calculateMortgage({ ...reference, downPayment: 0 }).principal).toBe(132000);
  });
  it('100% down payment needs no loan', () => {
    const r = calculateMortgage({ ...reference, downPayment: 132000 });
    expect(r.principal).toBe(0);
    expect(r.monthlyPayment).toBe(0);
    expect(r.totalInterest).toBe(0);
    expect(r.totalPurchaseCost).toBe(132000);
  });
  it('clamps an excessive down payment so the principal never goes negative', () => {
    const r = calculateMortgage({ ...reference, downPayment: 200000 });
    expect(r.principal).toBe(0);
    expect(r.downPayment).toBe(132000);
  });
  it('never returns NaN, Infinity or −0', () => {
    const r = calculateMortgage({ propertyPrice: Number.NaN, downPayment: -5, annualRatePct: Number.NaN, months: 0 });
    for (const v of Object.values(r)) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Object.is(v, -0)).toBe(false);
    }
  });
  it('stays accurate for a very small positive rate', () => {
    const p = annuityPayment(100000, 1e-9, 360);
    expect(p).toBeCloseTo(100000 / 360, 6);
    expect(p).toBeGreaterThan(100000 / 360);
  });
  it('handles large prices', () => {
    const r = calculateMortgage({ propertyPrice: 950_000_000, downPayment: 190_000_000, annualRatePct: 4, months: 360 });
    expect(Number.isFinite(r.monthlyPayment)).toBe(true);
    expect(r.totalBankRepayment).toBeCloseTo(r.principal + r.totalInterest, 0);
  });
  it('higher rates cost more for the same loan', () => {
    const a = calculateMortgage({ ...reference, annualRatePct: 3 });
    const b = calculateMortgage({ ...reference, annualRatePct: 4 });
    expect(b.totalInterest).toBeGreaterThan(a.totalInterest);
  });
});

describe('loan maths helpers', () => {
  it('reverses the annuity formula', () => {
    expect(principalFromPayment(511.82100483, 3.2, 300)).toBeCloseTo(105600, 3);
    expect(principalFromPayment(500, 0, 240)).toBe(120000);
  });
  it('gives the remaining balance after k payments', () => {
    expect(remainingBalance(105600, 3.2, 300, 120)).toBeCloseTo(73092.10, 2);
    expect(remainingBalance(105600, 3.2, 300, 300)).toBe(0);
    expect(remainingBalance(120000, 0, 240, 120)).toBe(60000);
  });
});
