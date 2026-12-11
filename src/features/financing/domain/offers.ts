import { buildSchedule } from './amortization';
import { rateSegments } from './rateStructure';

/** An offer the user typed in from a bank's documents. Never platform data. */
export interface BankOffer {
  id: string;
  bankName: string;
  loanAmount: number;
  years: number;
  initialRatePct: number;
  /** 0 or ≥ years means fixed for the whole period. */
  fixedYears: number;
  /** Assumed rate after the fixed period; null when fully fixed. */
  laterRatePct: number | null;
  /** As stated by the bank; shown for reference, never used in the instalment. */
  aprcPct: number | null;
  upfrontFees: number;
  monthlyFees: number;
  annualInsurance: number;
  earlyRepaymentTerms: string;
}

export interface OfferResult {
  id: string;
  initialPayment: number;
  /** null when the rate does not change during the loan. */
  paymentAfterFixed: number | null;
  upfrontPayment: number;
  totalInterest: number;
  totalBorrowingCost: number;
  totalPurchaseCost: number | null;
  potentialIncrease: number;
}

export function evaluateOffer(offer: BankOffer, propertyPrice: number | null): OfferResult {
  const months = Math.round(offer.years * 12);
  const fixedMonths = Math.round(offer.fixedYears * 12);
  const variable = offer.laterRatePct !== null && fixedMonths > 0 && fixedMonths < months;
  const segments = variable
    ? rateSegments({ kind: 'mixed', initialRatePct: offer.initialRatePct, fixedMonths, laterRatePct: offer.laterRatePct ?? 0 }, months)
    : rateSegments({ kind: 'fixed', annualRatePct: offer.initialRatePct }, months);
  const schedule = buildSchedule({ principal: offer.loanAmount, months, segments });
  const initialPayment = schedule.rows[0]?.payment ?? 0;
  const paymentAfterFixed = variable ? (schedule.rows[fixedMonths]?.payment ?? null) : null;
  const ownMoney = propertyPrice === null ? 0 : Math.max(0, propertyPrice - offer.loanAmount);
  const recurring = offer.monthlyFees * schedule.rows.length + (offer.annualInsurance * schedule.rows.length) / 12;
  const totalBorrowingCost = schedule.totals.interest + offer.upfrontFees + recurring;
  return {
    id: offer.id,
    initialPayment,
    paymentAfterFixed,
    upfrontPayment: ownMoney + offer.upfrontFees,
    totalInterest: schedule.totals.interest,
    totalBorrowingCost,
    totalPurchaseCost: propertyPrice === null ? null : ownMoney + offer.loanAmount + totalBorrowingCost,
    potentialIncrease: paymentAfterFixed === null ? 0 : Math.max(0, paymentAfterFixed - initialPayment),
  };
}

export interface OfferHighlights {
  lowestInitialPayment: string[];
  lowestTotalCost: string[];
  longestFixedPeriod: string[];
}

const CENT = 0.005;

function idsWhere<T extends { id: string }>(items: T[], value: (x: T) => number, pick: 'min' | 'max'): string[] {
  if (items.length < 2) return [];
  const values = items.map(value);
  const best = pick === 'min' ? Math.min(...values) : Math.max(...values);
  return items.filter((_, i) => Math.abs(values[i] - best) < CENT).map((x) => x.id);
}

/** Objective attributes only — no offer is ever called "best". */
export function offerHighlights(offers: BankOffer[], results: OfferResult[]): OfferHighlights {
  const fixedMonths = (o: BankOffer) => (o.laterRatePct === null || o.fixedYears >= o.years ? o.years : o.fixedYears);
  return {
    lowestInitialPayment: idsWhere(results, (r) => r.initialPayment, 'min'),
    lowestTotalCost: idsWhere(results, (r) => r.totalBorrowingCost, 'min'),
    longestFixedPeriod: idsWhere(offers, fixedMonths, 'max'),
  };
}
