import { describe, expect, it } from 'vitest';
import { amountStepFor, loanBreakdown, monthlyRepayment } from '../domain/mortgageMath';
import {
  ADVANCED_DEFAULTS, compareRentAndBuy, parseRentVsBuyInputs, rentVsBuyVerdict, suggestedRentFor,
} from '../domain/rentVsBuy';
import { getMortgageProfile, DEFAULT_MORTGAGE_PROFILE } from '../domain/mortgageProfiles';

describe('monthlyRepayment', () => {
  it('matches the standard annuity formula', () => {
    expect(monthlyRepayment(100000, 5, 30)).toBeCloseTo(536.82, 2);
    expect(monthlyRepayment(200000, 3.5, 25)).toBeCloseTo(1001.25, 2);
  });
  it('is 0 with nothing to repay, no rate or no term', () => {
    expect(monthlyRepayment(0, 5, 30)).toBe(0);
    expect(monthlyRepayment(-10, 5, 30)).toBe(0);
    expect(monthlyRepayment(100000, 0, 30)).toBe(0);
    expect(monthlyRepayment(100000, 5, 0)).toBe(0);
  });
});

describe('loanBreakdown', () => {
  it('splits what is repaid into principal and interest', () => {
    const payment = monthlyRepayment(80000, 5, 30);
    const b = loanBreakdown(100000, 20000, payment, 30);
    expect(b.loanAmount).toBe(80000);
    expect(b.totalPayment).toBeCloseTo(payment * 360, 6);
    expect(b.totalInterest).toBeCloseTo(b.totalPayment - 80000, 6);
    expect(b.principalPct).toBeCloseTo(80000 / b.totalPayment, 6);
  });
  it('never goes negative and has no principal share without payments', () => {
    expect(loanBreakdown(100000, 150000, 0, 30)).toEqual({ loanAmount: 0, totalPayment: 0, totalInterest: 0, principalPct: 0 });
  });
});

describe('amountStepFor', () => {
  it.each([[0, 1], [-5, 1], [100000, 500], [250000, 1000], [480000, 2000], [1200000, 5000], [50, 1]])('%i → %i', (price, step) => {
    expect(amountStepFor(price)).toBe(step);
  });
});

describe('rent vs buy', () => {
  const inputs = parseRentVsBuyInputs('', suggestedRentFor(200000), 8, ADVANCED_DEFAULTS);

  it('fills empty or zero fields with the defaults and suggests a rent', () => {
    expect(suggestedRentFor(200000)).toBe(667);
    expect(inputs).toMatchObject({ estimatedRent: 667, planningToStay: 8, downPaymentPercent: 20, interestRate: 3.5, loanTerm: 30, investmentReturnPercent: 7 });
    const typed = parseRentVsBuyInputs('900', 667, 5, { ...ADVANCED_DEFAULTS, interestRate: '', loanTerm: '0', maintenance: '2' });
    expect(typed).toMatchObject({ estimatedRent: 900, planningToStay: 5, interestRate: 3.5, loanTerm: 30, maintenance: 2 });
  });

  it('compounds the rent each year and lists one row per year', () => {
    const r = compareRentAndBuy(200000, inputs);
    expect(r.yearlyBreakdown).toHaveLength(8);
    expect(r.yearlyBreakdown[0].rentCost).toBeCloseTo(667 * 12, 6);
    expect(r.yearlyBreakdown[1].rentCost).toBeCloseTo(667 * 12 * 1.025, 6);
    const rentTotal = Array.from({ length: 8 }, (_, i) => 667 * 12 * 1.025 ** i).reduce((a, b) => a + b, 0);
    expect(r.totalRentCost).toBeCloseTo(rentTotal, 6);
    expect(r.yearlyBreakdown[7].homeValue).toBeCloseTo(200000 * 1.03 ** 8, 4);
  });

  // Golden values: what the calculator showed for 200,000 € in XK before the
  // B3 move (characterization snapshot): rent 69.924 €, own 75.598 €.
  it('gives the same figures as before the move', () => {
    const r = compareRentAndBuy(200000, inputs);
    expect(Math.round(r.totalRentCost)).toBe(69924);
    expect(Math.round(r.netBuyCost)).toBe(75598);
    expect(rentVsBuyVerdict(r).decision).toBe('Rent');
  });

  it('says buy only when buying is strictly cheaper', () => {
    expect(rentVsBuyVerdict({ totalRentCost: 100, netBuyCost: 80, yearlyBreakdown: [], breakEvenYear: 3 })).toEqual({ decision: 'Buy', savings: 20, breakEvenYear: 3 });
    expect(rentVsBuyVerdict({ totalRentCost: 100, netBuyCost: 100, yearlyBreakdown: [] })).toEqual({ decision: 'Rent', savings: 0, breakEvenYear: undefined });
  });
});

describe('mortgage profiles', () => {
  it('falls back to the default market for an unknown country', () => {
    expect(getMortgageProfile('ZZ')).toBe(DEFAULT_MORTGAGE_PROFILE);
  });
});
