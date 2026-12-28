import ClaudeSpend, { WHOLE_SITE } from '../../../models/ClaudeSpend';
import { apiLogger } from '../../../utils/logger';
import {
  accountLimitUsd,
  callCostUsd,
  ClaudeAccountLimitError,
  ClaudeBudgetReachedError,
  monthlyBudgetUsd,
  spendMonth,
} from '../domain/spend';

const budget = (): number => monthlyBudgetUsd(process.env.CLAUDE_MONTHLY_BUDGET_USD);

/**
 * Throws once the site's budget, or this account's share of it, is spent for
 * the month. If the spend can't be read this throws too: without the count
 * there is no limit. Calls already running when a limit is reached still
 * finish, so it can be passed by a few cents.
 */
export const assertWithinBudget = async (account: string): Promise<void> => {
  const rows = await ClaudeSpend.find({ month: spendMonth(new Date()), account: { $in: [WHOLE_SITE, account] } }).lean();
  const spentBy = (who: string): number => rows.find((row) => row.account === who)?.costUsd ?? 0;

  if (spentBy(WHOLE_SITE) >= budget()) throw new ClaudeBudgetReachedError(spentBy(WHOLE_SITE), budget());
  // Our own jobs run on the site's account: only the whole budget limits them.
  if (account !== WHOLE_SITE && spentBy(account) >= accountLimitUsd(budget())) throw new ClaudeAccountLimitError(account, spentBy(account));
};

export interface CallUsage {
  feature: string;
  /** The user the call was made for, VISITORS, or WHOLE_SITE for our own jobs. */
  account: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

const addTo = (account: string, costUsd: number) =>
  ClaudeSpend.findOneAndUpdate(
    { month: spendMonth(new Date()), account },
    { $inc: { costUsd, calls: 1 } },
    { upsert: true, new: true }
  ).lean();

/** Add one call to this month's spend. A failure is logged and not thrown: the answer is already paid for. */
export const recordSpend = async ({ feature, account, model, inputTokens, outputTokens }: CallUsage): Promise<void> => {
  const cost = callCostUsd(model, inputTokens, outputTokens);
  const call = `Claude ${feature}: ${model}, ${inputTokens} tokens in, ${outputTokens} out, $${cost.toFixed(5)}`;
  try {
    const [site] = await Promise.all([addTo(WHOLE_SITE, cost), ...(account === WHOLE_SITE ? [] : [addTo(account, cost)])]);
    apiLogger.info(`${call} ($${(site?.costUsd ?? cost).toFixed(2)} of $${budget().toFixed(2)} this month)`);
  } catch (error) {
    apiLogger.error(`${call}, but the spend could not be saved: ${error instanceof Error ? error.message : String(error)}`);
  }
};
