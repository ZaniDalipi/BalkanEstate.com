import { readValuationOpinion, VALUATION_SCHEMA, valuationInstructions, type ValuationOpinion } from '../domain/valuationInsight';
import { askForJson } from '../infrastructure/claudeClient';

/** An opinion on a valuation; throws when there is none, and the caller goes on with the calculated one. */
export const valuationOpinion = async (account: string, language: string, calculated: number, facts: object): Promise<ValuationOpinion> => {
  const answer = await askForJson<unknown>({
    feature: 'valuation', account, instructions: valuationInstructions(language), content: JSON.stringify({ ...facts, calculatedValue: calculated }),
  }, VALUATION_SCHEMA);
  const opinion = readValuationOpinion(JSON.stringify(answer), calculated);
  if (!opinion) throw new Error('The valuation answer was not usable');
  return opinion;
};
