import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { isAppError } from './AppError';
import { answerAppError } from './coded';

export interface HandleOptions {
  /**
   * Add `error: String(err)` to the 500 body. Only for endpoints whose existing
   * contract already includes it (some admin endpoints); new code leaves it off.
   */
  exposeError?: boolean;
}

/**
 * Wrap an async controller so every handler answers errors the same way:
 * - `AppError` → its status and body;
 * - anything else → 500 with `{ message: fallbackMessage }`.
 *
 * Replaces the per-handler try/catch blocks without changing what clients see.
 */
export const handle = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
  fallbackMessage: string,
  options: HandleOptions = {},
): RequestHandler =>
  async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (err) {
      if (res.headersSent) return;
      if (isAppError(err)) {
        res.status(err.status).json(err.body);
        return;
      }
      if (answerAppError(err, res)) return;
      res.status(500).json(
        options.exposeError ? { message: fallbackMessage, error: String(err) } : { message: fallbackMessage },
      );
    }
  };
