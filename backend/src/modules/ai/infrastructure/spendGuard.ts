import ClaudeSpend from '../../../models/ClaudeSpend';
import { apiLogger } from '../../../utils/logger';
import { callCostUsd, ClaudeBudgetReachedError, monthlyBudgetUsd, spendMonth } from '../domain/spend';

const budget = (): number => monthlyBudgetUsd(process.env.CLAUDE_MONTHLY_BUDGET_USD);

/**
 * Throws once this month's budget is spent. If the spend can't be read this
 * throws too: without the count there is no limit. Calls already running when
 * the budget runs out still finish, so it can be passed by a few cents.
 */
export const assertWithinBudget = async (): Promise<void> => {
  const spent = (await ClaudeSpend.findOne({ month: spendMonth(new Date()) }).lean())?.costUsd ?? 0;
  if (spent >= budget()) throw new ClaudeBudgetReachedError(spent, budget());
};

export interface CallUsage {
  feature: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

/** Add one call to this month's spend. A failure is logged and not thrown: the answer is already paid for. */
export const recordSpend = async ({ feature, model, inputTokens, outputTokens }: CallUsage): Promise<void> => {
  const cost = callCostUsd(model, inputTokens, outputTokens);
  const call = `Claude ${feature}: ${model}, ${inputTokens} tokens in, ${outputTokens} out, $${cost.toFixed(5)}`;
  try {
    const month = await ClaudeSpend.findOneAndUpdate(
      { month: spendMonth(new Date()) },
      { $inc: { costUsd: cost, calls: 1 } },
      { upsert: true, new: true }
    ).lean();
    apiLogger.info(`${call} ($${(month?.costUsd ?? cost).toFixed(2)} of $${budget().toFixed(2)} this month)`);
  } catch (error) {
    apiLogger.error(`${call}, but the spend could not be saved: ${error instanceof Error ? error.message : String(error)}`);
  }
};
