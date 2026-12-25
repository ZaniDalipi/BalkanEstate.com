import { readValuationOpinion, VALUATION_SCHEMA, valuationInstructions, type ValuationOpinion } from '../domain/valuationInsight';
import { askGemini } from '../infrastructure/geminiClient';

const MAX_TOKENS = 8_192;

/** An opinion on a valuation; throws when there is none, and the caller goes on with the calculated one. */
export const valuationOpinion = async (account: string, language: string, calculated: number, facts: object): Promise<ValuationOpinion> => {
  const answer = await askGemini({
    account, instructions: valuationInstructions(language), input: JSON.stringify({ ...facts, calculatedValue: calculated }), schema: VALUATION_SCHEMA, maxOutputTokens: MAX_TOKENS,
  });
  const opinion = readValuationOpinion(answer, calculated);
  if (!opinion) throw new Error('The valuation answer was not usable');
  return opinion;
};
