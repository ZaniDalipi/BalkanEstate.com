import { principalFromPayment } from './loanMath';

export const DTI_OPTIONS = [25, 30, 35, 40, 50] as const;

export interface AffordabilityInput {
  /** Net monthly household income, EUR. */
  netIncome: number;
  otherIncome: number;
  existingLoans: number;
  otherDebts: number;
  livingExpenses: number;
  savingsTarget: number;
  mortgagePayment: number;
  /** Budgeting assumption chosen by the user, in percent — not a bank rule. */
  maxDebtRatioPct: number;
  /** For the reverse calculation of an indicative loan. */
  annualRatePct: number;
  months: number;
  availableOwnMoney: number;
}

export interface AffordabilityResult {
  combinedIncome: number;
  currentDebts: number;
  totalDebtsWithMortgage: number;
  /** null when there is no income to divide by. */
  debtToIncomePct: number | null;
  remainingAfterDebts: number;
  remainingAfterLiving: number;
  /** Monthly amount left for a mortgage under the chosen ratio; may be 0. */
  mortgageBudget: number;
  fitsBudget: boolean;
  indicativeLoan: number;
  indicativePropertyBudget: number;
}

const pos = (v: number): number => (Number.isFinite(v) && v > 0 ? v : 0);

export function computeAffordability(input: AffordabilityInput): AffordabilityResult {
  const combinedIncome = pos(input.netIncome) + pos(input.otherIncome);
  const currentDebts = pos(input.existingLoans) + pos(input.otherDebts);
  const payment = pos(input.mortgagePayment);
  const totalDebtsWithMortgage = currentDebts + payment;
  const debtToIncomePct = combinedIncome > 0 ? (totalDebtsWithMortgage / combinedIncome) * 100 : null;
  const remainingAfterDebts = combinedIncome - totalDebtsWithMortgage;
  const remainingAfterLiving = remainingAfterDebts - pos(input.livingExpenses) - pos(input.savingsTarget);
  const mortgageBudget = Math.max(0, (combinedIncome * pos(input.maxDebtRatioPct)) / 100 - currentDebts);
  const indicativeLoan = principalFromPayment(mortgageBudget, input.annualRatePct, input.months);
  return {
    combinedIncome,
    currentDebts,
    totalDebtsWithMortgage,
    debtToIncomePct,
    remainingAfterDebts,
    remainingAfterLiving,
    mortgageBudget,
    fitsBudget: combinedIncome > 0 && payment <= mortgageBudget,
    indicativeLoan,
    indicativePropertyBudget: indicativeLoan + pos(input.availableOwnMoney),
  };
}
