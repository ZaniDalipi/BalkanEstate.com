import ClaudeSpend, { WHOLE_SITE } from '../../../models/ClaudeSpend';
import { callCostUsd, ClaudeAccountLimitError, ClaudeBudgetReachedError, DEFAULT_MONTHLY_BUDGET_USD, monthlyBudgetUsd, spendMonth } from '../domain/spend';
import { assertWithinBudget, recordSpend } from '../infrastructure/spendGuard';

describe('Claude prices', () => {
  it.each([
    ['claude-haiku-5-5', 12_000, 1_500, 0.00195],
    ['claude-haiku-5-5', 200_000, 1_000, 0.1025], // above 100,000 tokens Haiku costs five times as much
    ['claude-opus-5-6', 12_000, 1_500, 0.078],
    ['claude-not-listed', 12_000, 1_500, 0.195],
  ])('%s: %d tokens in and %d out', (model, input, output, cost) => {
    expect(callCostUsd(model, input, output)).toBeCloseTo(cost, 8);
  });
});

describe('the monthly budget setting', () => {
  it.each([['25', 25], ['2.5', 2.5], ['0', 0]])('reads %s', (value, budget) => {
    expect(monthlyBudgetUsd(value)).toBe(budget);
  });

  it.each([undefined, '', '  ', 'ten', '-5', 'Infinity'])('uses the default, not "no limit", for %p', (value) => {
    expect(monthlyBudgetUsd(value)).toBe(DEFAULT_MONTHLY_BUDGET_USD);
  });
});

describe('the monthly spend', () => {
  const call = { feature: 'test', model: 'claude-haiku-5-5', inputTokens: 1_000_000 / 2, outputTokens: 0 }; // $0.25
  beforeAll(() => ClaudeSpend.init());
  beforeEach(() => { process.env.CLAUDE_MONTHLY_BUDGET_USD = '1'; });
  afterAll(() => { delete process.env.CLAUDE_MONTHLY_BUDGET_USD; });

  it('lets calls through until the budget is spent, then stops them', async () => {
    await recordSpend({ ...call, account: 'a' });
    await expect(assertWithinBudget('new')).resolves.toBeUndefined();

    // At the same moment: none may be lost from the count.
    await Promise.all(['b', 'c', 'd'].map((account) => recordSpend({ ...call, account })));
    expect(await ClaudeSpend.findOne({ account: WHOLE_SITE }).lean()).toMatchObject({ month: spendMonth(new Date()), costUsd: 1, calls: 4 });
    await expect(assertWithinBudget('new')).rejects.toThrow(ClaudeBudgetReachedError);
  });

  it('stops one account at a tenth of the budget and leaves the others alone', async () => {
    await recordSpend({ ...call, account: 'greedy' });
    await expect(assertWithinBudget('greedy')).rejects.toThrow(ClaudeAccountLimitError);
    await expect(assertWithinBudget('other')).resolves.toBeUndefined();
  });

  it('counts our own jobs once and holds them to the whole budget only', async () => {
    await recordSpend({ ...call, account: WHOLE_SITE });
    expect(await ClaudeSpend.find().lean()).toMatchObject([{ account: WHOLE_SITE, costUsd: 0.25, calls: 1 }]);
    await expect(assertWithinBudget(WHOLE_SITE)).resolves.toBeUndefined();
  });

  it('starts again in a new month', async () => {
    await ClaudeSpend.create(['a', WHOLE_SITE].map((account) => ({ month: '2020-01', account, costUsd: 500, calls: 1 })));
    await expect(assertWithinBudget('a')).resolves.toBeUndefined();
  });

  it('allows nothing with a budget of 0', async () => {
    process.env.CLAUDE_MONTHLY_BUDGET_USD = '0';
    await expect(assertWithinBudget('a')).rejects.toThrow(ClaudeBudgetReachedError);
  });
});
