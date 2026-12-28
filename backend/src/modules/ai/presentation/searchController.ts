import type { Request, Response } from 'express';
import User from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { isPlainObject } from '../../../shared/validation';
import { withMonthlyQuota } from '../../../utils/monthlyQuota';
import { resolvePlanLimit } from '../../../utils/planLimits';
import { replyToSearch } from '../application/searchChat';
import { nameSearch, nameSearchArea } from '../application/searchName';
import { AiDailyLimitError } from '../domain/dailyLimit';
import { GEMINI_OFF_MESSAGE, isGeminiAllowed } from '../domain/geminiAccess';
import { isCoordinates } from '../domain/requestText';
import { readHistory, readListings } from '../domain/searchChat';
import { isGeminiConfigured } from '../infrastructure/geminiClient';

const requireGemini = (): void => {
  if (!isGeminiAllowed()) throw new AppError(503, 'AI_NOT_CONFIGURED', `${GEMINI_OFF_MESSAGE}.`);
  if (!isGeminiConfigured()) throw new AppError(503, 'AI_NOT_CONFIGURED', 'AI service is not available.');
};

/** A used-up day is a clear answer, not a server fault. */
const withLimitAnswer = async <T>(work: () => Promise<T>): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    if (!(error instanceof AiDailyLimitError)) throw error;
    if (error.scope === 'account') throw new AppError(429, 'AI_DAILY_LIMIT', 'You have reached the AI limit for today. Please try again tomorrow.');
    throw new AppError(503, 'AI_BUDGET_REACHED', 'AI service is temporarily unavailable. Please try again later.');
  }
};

/** POST /api/ai/chat — the search assistant. */
export const aiChat = handle(async (req: Request, res: Response) => {
  requireGemini();
  const history = readHistory(req.body?.history);
  if (!history) throw AppError.badRequest('INVALID_FIELD', 'history must be a list of messages with sender and text.', 'history');
  const listings = readListings(req.body?.properties);
  if (!listings) throw AppError.badRequest('INVALID_FIELD', 'properties is required and must be an array.', 'properties');

  const user = await User.findById(req.user?._id);
  if (!user) throw AppError.unauthorized();
  const account = String(user._id);
  const limit = await resolvePlanLimit(user, 'AI_MESSAGES');
  const reply = await withLimitAnswer(() =>
    withMonthlyQuota({ userId: account, field: 'aiMessagesUsage', limit }, () => replyToSearch(account, history, listings)));
  if (reply.ok === false) {
    res.status(429).json({
      message: `AI message limit reached. You have used all ${limit} messages for this month.`,
      limit, used: reply.used, remaining: 0, resetDate: reply.resetDate,
    });
    return;
  }
  res.json(reply.value);
}, 'Failed to get AI chat response. Please try again later.');

/** POST /api/ai/generate-search-name — from filters, or from a point on the map. */
export const generateSearchName = handle(async (req: Request, res: Response) => {
  requireGemini();
  const { filters, lat, lng } = req.body ?? {};
  if (!isPlainObject(filters)) throw AppError.badRequest('INVALID_FIELD', 'filters is required and must be an object.', 'filters');
  const account = String(req.user?._id);
  const name = await withLimitAnswer(() => (isCoordinates(lat, lng) ? nameSearchArea(account, lat, lng) : nameSearch(account, filters)));
  res.json({ name });
}, 'Failed to generate search name. Please try again later.');
