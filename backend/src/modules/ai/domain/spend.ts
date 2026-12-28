/** Dollars per million tokens, from Anthropic's price list (December 2026). */
interface Price {
  input: number;
  output: number;
}

const HAIKU_LONG_PROMPT_TOKENS = 100_000;
const HAIKU: Price = { input: 0.1, output: 0.5 };
const HAIKU_LONG: Price = { input: 0.5, output: 2.5 };
const SONNET: Price = { input: 2, output: 10 };
const OPUS: Price = { input: 4, output: 20 };
/** For a model not listed here: priced high, so the budget stops early and never late. */
const UNKNOWN: Price = { input: 10, output: 50 };

const priceOf = (model: string, inputTokens: number): Price => {
  if (model === 'claude-haiku-5-5') return inputTokens > HAIKU_LONG_PROMPT_TOKENS ? HAIKU_LONG : HAIKU;
  if (model === 'claude-sonnet-5-6') return SONNET;
  if (model === 'claude-opus-5-6') return OPUS;
  return UNKNOWN;
};

/** What one call cost. Thinking is part of the output tokens. */
export const callCostUsd = (model: string, inputTokens: number, outputTokens: number): number => {
  const { input, output } = priceOf(model, inputTokens);
  return (inputTokens * input + outputTokens * output) / 1_000_000;
};

export const DEFAULT_MONTHLY_BUDGET_USD = 10;

/**
 * The monthly budget from its env value. 0 switches Claude off; a missing or
 * unreadable value means the default, never "no limit".
 */
export const monthlyBudgetUsd = (value: string | undefined): number => {
  const budget = value?.trim() ? Number(value) : NaN;
  return Number.isFinite(budget) && budget >= 0 ? budget : DEFAULT_MONTHLY_BUDGET_USD;
};

/**
 * The most one account may spend of the site's budget, whatever its plan, so
 * nobody can use it all up and leave the others without AI. At the default
 * budget this is a dollar: about 500 listings filled in from photos.
 */
const ACCOUNT_SHARE = 0.1;

/** Visitors without an account share one account's part, so they can't use up the budget and no address is stored. */
export const VISITORS = 'visitors';
export const spendAccount = (userId: string | undefined): string => userId ?? VISITORS;

export const accountLimitUsd = (budgetUsd: number): number => budgetUsd * ACCOUNT_SHARE;

/** Spend is counted per calendar month in UTC, like Anthropic's own spend limits. */
export const spendMonth = (now: Date): string => now.toISOString().slice(0, 7);

export class ClaudeBudgetReachedError extends Error {
  constructor(spentUsd: number, budgetUsd: number) {
    super(`Claude budget reached: $${spentUsd.toFixed(2)} of $${budgetUsd.toFixed(2)} spent this month`);
    this.name = 'ClaudeBudgetReachedError';
  }
}

export class ClaudeAccountLimitError extends Error {
  constructor(account: string, spentUsd: number) {
    super(`Claude limit of account ${account} reached: $${spentUsd.toFixed(2)} spent this month`);
    this.name = 'ClaudeAccountLimitError';
  }
}
