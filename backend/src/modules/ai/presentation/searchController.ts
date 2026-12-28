import type { Request, Response } from 'express';
import { AppError, handle } from '../../../shared/http';
import { isPlainObject } from '../../../shared/validation';
import { nameSearch, nameSearchArea } from '../application/searchName';
import { isCoordinates } from '../domain/requestText';
import { ClaudeAccountLimitError, ClaudeBudgetReachedError } from '../domain/spend';
import { isClaudeConfigured } from '../infrastructure/claudeClient';

const requireClaude = (): void => {
  if (!isClaudeConfigured()) throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI service is not available.');
};

/** A used-up budget is a clear answer, not a server fault. */
const withLimitAnswer = async <T>(work: () => Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ClaudeAccountLimitError) throw new AppError(429, 'AI_ACCOUNT_LIMIT', 'You have reached the AI limit of your account for this month.');
    if (error instanceof ClaudeBudgetReachedError) throw new AppError(503, 'AI_BUDGET_REACHED', 'AI service is temporarily unavailable. Please try again later.');
    throw error;
  }
};

/** POST /api/ai/generate-search-name — from filters, or from a point on the map. */
export const generateSearchName = handle(async (req: Request, res: Response) => {
  requireClaude();
  const { filters, lat, lng } = req.body ?? {};
  if (!isPlainObject(filters)) throw AppError.badRequest('INVALID_FIELD', 'filters is required and must be an object.', 'filters');
  const account = String(req.user?._id);
  const name = await withLimitAnswer(() => (isCoordinates(lat, lng) ? nameSearchArea(account, lat, lng) : nameSearch(account, filters)));
  res.json({ name });
}, 'Failed to generate search name. Please try again later.');
