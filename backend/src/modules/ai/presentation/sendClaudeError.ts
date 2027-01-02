import type { Response } from 'express';
import { ClaudeAccountLimitError, ClaudeBudgetReachedError } from '../domain/spend';

/** 503 when the site's Claude budget is spent, 429 when this account's share is, otherwise 500 with `message`. */
export const sendClaudeError = (res: Response, error: unknown, message: string): void => {
  if (error instanceof ClaudeBudgetReachedError) {
    res.status(503).json({ code: 'AI_BUDGET_REACHED', message: 'AI service is temporarily unavailable. Please try again later.' });
    return;
  }
  if (error instanceof ClaudeAccountLimitError) {
    res.status(429).json({ code: 'AI_ACCOUNT_LIMIT', message: 'You have reached the AI limit of your account for this month.' });
    return;
  }
  res.status(500).json({ message });
};
