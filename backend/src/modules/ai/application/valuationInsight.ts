import { readValuationOpinion, VALUATION_SCHEMA, valuationInstructions, type ValuationOpinion } from '../domain/valuationInsight';
import { spendAccount } from '../domain/spend';
import { askForJson, WAITING_TIMEOUT_MS } from '../infrastructure/claudeClient';

/** An opinion on a valuation; throws when there is none, and the caller goes on with the calculated one. */
export const valuationOpinion = async (userId: string | undefined, language: string, calculated: number, facts: object): Promise<ValuationOpinion> => {
  const answer = await askForJson<unknown>({
    feature: 'valuation', account: spendAccount(userId), instructions: valuationInstructions(language),
    content: JSON.stringify({ ...facts, calculatedValue: calculated }), timeoutMs: WAITING_TIMEOUT_MS,
  }, VALUATION_SCHEMA);
  const opinion = readValuationOpinion(answer, calculated);
  if (!opinion) throw new Error('The valuation answer was not usable');
  return opinion;
};
