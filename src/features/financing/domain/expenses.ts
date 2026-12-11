/**
 * Optional purchase and loan expenses. Nothing is applied automatically: no
 * country's taxes, VAT or commissions are assumed — the user enters them.
 */
export const EXPENSE_IDS = [
  'transferTax', 'vat', 'notary', 'legal', 'agency', 'propertyRegistration',
  'mortgageRegistration', 'bankProcessing', 'valuation', 'propertyInsurance',
  'lifeInsurance', 'renovation', 'other',
] as const;

export type ExpenseId = (typeof EXPENSE_IDS)[number];

/** When the money is paid. "financed" means it is added to the loan. */
export type ExpenseTiming = 'upfront' | 'financed' | 'monthly' | 'annual';

export type ExpenseAmount =
  | { kind: 'fixed'; eur: number }
  | { kind: 'percent'; pct: number; base: 'price' | 'loan' };

export interface ExpenseItem {
  id: ExpenseId;
  enabled: boolean;
  amount: ExpenseAmount;
  timing: ExpenseTiming;
}

/** Costs of the loan itself, counted in the cost of borrowing. */
export const LOAN_RELATED: ReadonlySet<ExpenseId> = new Set<ExpenseId>([
  'mortgageRegistration', 'bankProcessing', 'valuation', 'propertyInsurance', 'lifeInsurance',
]);

export function defaultExpenses(): ExpenseItem[] {
  const recurring: Partial<Record<ExpenseId, ExpenseTiming>> = { propertyInsurance: 'annual', lifeInsurance: 'annual' };
  return EXPENSE_IDS.map((id) => ({
    id, enabled: false, amount: { kind: 'fixed', eur: 0 }, timing: recurring[id] ?? 'upfront',
  }));
}

export interface ExpenseBases {
  price: number;
  /** The loan before any financed expense, so percentages never feed on themselves. */
  loan: number;
  /** VAT already included in the price must not be added again. */
  vatIncludedInPrice: boolean;
}

export function expenseAmount(item: ExpenseItem, bases: ExpenseBases): number {
  if (!item.enabled) return 0;
  if (item.id === 'vat' && bases.vatIncludedInPrice) return 0;
  const a = item.amount;
  const value = a.kind === 'fixed' ? a.eur : ((a.base === 'price' ? bases.price : bases.loan) * a.pct) / 100;
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export interface ExpenseSummary {
  upfront: number;
  financed: number;
  monthly: number;
  annual: number;
  /** monthly + annual / 12 */
  monthlyEquivalent: number;
  /** Per-period amounts of loan-related items, split the same way. */
  loanRelated: { upfront: number; financed: number; monthlyEquivalent: number };
  any: boolean;
}

export function summarizeExpenses(items: ExpenseItem[], bases: ExpenseBases): ExpenseSummary {
  const s: ExpenseSummary = {
    upfront: 0, financed: 0, monthly: 0, annual: 0, monthlyEquivalent: 0,
    loanRelated: { upfront: 0, financed: 0, monthlyEquivalent: 0 }, any: false,
  };
  for (const item of items) {
    const amount = expenseAmount(item, bases);
    if (amount <= 0) continue;
    s.any = true;
    s[item.timing] += amount;
    if (!LOAN_RELATED.has(item.id)) continue;
    if (item.timing === 'upfront') s.loanRelated.upfront += amount;
    else if (item.timing === 'financed') s.loanRelated.financed += amount;
    else s.loanRelated.monthlyEquivalent += item.timing === 'monthly' ? amount : amount / 12;
  }
  s.monthlyEquivalent = s.monthly + s.annual / 12;
  return s;
}
